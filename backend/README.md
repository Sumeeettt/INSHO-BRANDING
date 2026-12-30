# Insho backend — Phase 5

Run commands from `backend/` using the existing Node runtime with `node:sqlite`
support. Configure `.env` from `.env.example`; keep uploads and the database
private. No frontend integration or email delivery is implemented here.

```sh
npm run typecheck
npm run build
npm start
```

`npm run dev` runs the existing development watcher. Do not use that watcher as
a detached server.

## Attachment API

All attachment requests require `Authorization: Bearer <edit-token>`. The same
30-day edit token authenticates enquiry retrieval, form editing, and attachment
changes. Tokens are never included in public creation responses. Token delivery
remains part of the future email phase.

| Method | Path | Request | Success |
| --- | --- | --- | --- |
| GET | `/api/enquiry/attachments/:id` | No body | 200, streamed file |
| POST | `/api/enquiry/attachments` | Multipart `revision` and `attachments` | 200, updated attachment list |
| DELETE | `/api/enquiry/attachments/:id` | JSON `{ "revision": 2 }` | 200, updated attachment list |

For additions, `revision` is a multipart text field containing a JSON positive
integer, such as `2`. Repeat the `attachments` file field for each new file.
At least one file is required. The `enquiry` field is used only by the existing
creation endpoint, not the attachment endpoint.

Example addition/removal response:

```json
{
  "success": true,
  "enquiryId": "existing-enquiry-uuid",
  "revision": 3,
  "updatedAt": "2026-12-28T12:00:00.000Z",
  "attachments": [
    {
      "id": "attachment-uuid",
      "originalName": "proposal.pdf",
      "mimeType": "application/pdf",
      "size": 4096
    }
  ]
}
```

Attachment changes preserve the enquiry UUID, creation timestamp, form data,
and every attachment not explicitly removed. Each successful addition request
or removal increments the same revision used by `PATCH /api/enquiry/edit`.
Form edits continue to accept the complete enquiry object and preserve files.
After a 409 response, retrieve `/api/enquiry/edit` and reconcile changes before
retrying with its current revision. An addition rejected with 409 must be
uploaded again; its temporary files are cleaned up.

The final enquiry may contain at most five attachments, each at most 10 MiB,
totalling at most 50 MiB. JPG/JPEG, PNG, WEBP and PDF use the existing extension,
MIME and signature checks. Authentication happens before multipart parsing;
authentication, revision, aggregate limits, inserts and revision updates are
checked again within `BEGIN IMMEDIATE`. No asynchronous work occurs inside the
transaction, so simultaneous requests cannot bypass those checks.

Missing, malformed, unknown or expired authorization returns 401. Downloads
return 404 for invalid UUIDs, unknown or unowned attachments, missing files,
inaccessible files and invalid stored file paths. Unsupported methods return
405 with `Allow`. Invalid revisions return 400, stale revisions 409, unsupported
uploads 415 and size/count violations 413. Unexpected failures return a generic
500 without storage paths or internal filenames. If a stream fails after headers
have been sent, the connection closes; a JSON error can no longer be sent.

Downloads open only validated direct children of the configured private upload
directory. They reject directory symlinks at the upload root, final-file
symlinks and non-regular files, then stream from the checked descriptor.
Responses use attachment disposition with a sanitized ASCII fallback and UTF-8
filename, actual file length, stored MIME type, `no-store` and `nosniff`.
Client disconnects close the stream and descriptor. Never serve the upload
directory through Astro or a public static-file route.

## File deletion and recovery

The only schema addition is `attachment_cleanup`, created automatically without
altering existing enquiry or attachment records. A removal transaction deletes
metadata, queues the stored file location, and updates the revision together.
Physical unlinking happens after commit. A failed transaction therefore leaves
the original file intact and referenced.

A successful removal revokes API access even when physical deletion fails.
The cleanup queue retains failed deletions and retries on backend startup and
after subsequent removals. Cleanup checks that no live attachment references the
file and restricts deletion to validated managed filenames inside the private
directory. Missing files count as already cleaned. Filesystem failures produce
a generic server log message; fix the directory/permissions issue and restart
to retry. Pending work survives a crash between metadata commit and unlink, or
between unlink and queue acknowledgement. Do not manually remove files still
referenced by `attachments`.

Rejected new uploads are removed immediately. Abrupt process termination during
an unfinished upload can still leave an unreferenced file, as in the original
upload implementation; the deletion queue deliberately does not sweep arbitrary
files from the upload directory. It only cleans explicitly queued removals.

## Integration tests

```sh
npm test
```

The native Node test runner builds the backend, starts a compiled server on a
temporary localhost port, and uses a dedicated temporary SQLite database and
upload directory. It seeds authorization only in that isolated test database,
does not print raw tokens, stops its own server, and deletes only its own
temporary directory. It never reads or modifies `backend/data`.

Coverage includes creation/editing regressions, valid PDF and PNG integrity,
authorization and expiry, cross-enquiry access, safe filename headers,
traversal/symlink rejection, size/count limits, concurrent changes, injected
database failures, durable deletion retries, client disconnects, upload cleanup,
and SQLite/filesystem consistency.
