import assert from "node:assert/strict";
import { test } from "node:test";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { createServer } from "node:net";
import { request } from "node:http";
import {
  existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync,
  readdirSync, renameSync, rmSync, symlinkSync, writeFileSync
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const backend = dirname(dirname(fileURLToPath(import.meta.url)));
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=", "base64");
// A complete one-page PDF, including byte-correct cross references.
function makePdf() {
  let source = "%PDF-1.4\n";
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 72 72] /Resources << >> >>"
  ];
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(Buffer.byteLength(source));
    source += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xref = Buffer.byteLength(source);
  source += "xref\n0 4\n0000000000 65535 f \n";
  source += offsets.slice(1).map(offset => `${String(offset).padStart(10, "0")} 00000 n \n`).join("");
  source += `trailer\n<< /Size 4 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(source);
}
const pdf = makePdf();
const enquiry = { name: "Phase 5 test", email: "phase5@example.test", message: "Dedicated test record", futureField: { value: 42 } };
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

test("Phase 5 isolated HTTP integration", { timeout: 120000 }, async t => {
  const root = mkdtempSync(join(tmpdir(), "insho-phase5-"));
  const uploads = join(root, "uploads");
  const databasePath = join(root, "enquiries.db");
  let child;
  let db;
  let base;
  let port;
  let logs = "";

  async function start() {
    const listener = createServer();
    await new Promise((resolve, reject) => {
      listener.once("error", reject);
      listener.listen(0, "127.0.0.1", resolve);
    });
    port = listener.address().port;
    await new Promise(resolve => listener.close(resolve));
    base = `http://127.0.0.1:${port}`;
    child = spawn(process.execPath, ["dist/server.js"], {
      cwd: backend,
      env: { ...process.env, HOST: "127.0.0.1", PORT: String(port), DATABASE_PATH: databasePath, UPLOAD_DIRECTORY: uploads },
      stdio: ["ignore", "pipe", "pipe"]
    });
    child.stdout.on("data", chunk => { logs += chunk; });
    child.stderr.on("data", chunk => { logs += chunk; });
    for (let attempt = 0; attempt < 100; attempt++) {
      if (child.exitCode !== null) throw new Error("Isolated backend exited before becoming ready");
      try {
        const response = await fetch(`${base}/api/health`);
        if (response.ok) return;
      } catch {}
      await pause(30);
    }
    throw new Error("Isolated backend did not become ready");
  }
  async function stop() {
    if (child && child.exitCode === null) {
      const exited = once(child, "exit");
      child.kill("SIGTERM");
      await exited;
    }
  }
  async function api(path, { token, body, method = "GET", headers = {} } = {}) {
    if (token) headers.Authorization = `Bearer ${token}`;
    if (body !== undefined && !(body instanceof FormData)) {
      headers["Content-Type"] = "application/json";
      body = JSON.stringify(body);
    }
    return fetch(`${base}${path}`, { method, headers, body });
  }
  function multipart(revision, files = [{ data: png, name: "sample.png", type: "image/png" }], create = false) {
    const body = new FormData();
    body.append(create ? "enquiry" : "revision", JSON.stringify(create ? enquiry : revision));
    for (const file of files) body.append("attachments", new Blob([file.data], { type: file.type }), file.name);
    return body;
  }
  async function fixture(files = []) {
    const response = await api("/api/enquiry", {
      method: "POST", body: files.length ? multipart(null, files, true) : enquiry
    });
    assert.equal(response.status, 201);
    const created = await response.json();
    assert.equal(Object.hasOwn(created, "editToken"), false);
    const token = randomBytes(32).toString("hex");
    // Test-only authorization provisioning. Never add token exposure to the API.
    db.prepare("UPDATE enquiries SET edit_token_hash = ? WHERE id = ?")
      .run(createHash("sha256").update(token).digest("hex"), created.enquiryId);
    return { id: created.enquiryId, token };
  }
  const pngFile = { data: png, name: "sample.png", type: "image/png" };
  const pdfFile = { data: pdf, name: "proposal.pdf", type: "application/pdf" };
  const rows = f => db.prepare("SELECT * FROM attachments WHERE enquiry_id = ? ORDER BY id").all(f.id);
  const revision = f => db.prepare("SELECT revision FROM enquiries WHERE id = ?").get(f.id).revision;
  const files = () => existsSync(uploads) ? readdirSync(uploads).sort() : [];
  const add = (f, rev = revision(f), data) => api("/api/enquiry/attachments", { method: "POST", token: f.token, body: multipart(rev, data) });
  const download = (f, id) => api(`/api/enquiry/attachments/${id}`, { token: f.token });
  const remove = (f, id, rev = revision(f)) => api(`/api/enquiry/attachments/${id}`, { method: "DELETE", token: f.token, body: { revision: rev } });

  try {
    await start();
    db = new DatabaseSync(databasePath);
    db.exec("PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;");

    await t.test("creation, JSON editing and authorization regressions", async () => {
      const f = await fixture();
      const stored = db.prepare("SELECT * FROM enquiries WHERE id = ?").get(f.id);
      assert.equal(stored.token_expires_at - Date.parse(stored.created_at), 30 * 86400000);
      const editable = await (await api("/api/enquiry/edit", { token: f.token })).json();
      assert.equal(editable.enquiry.additionalFields.futureField.value, 42);
      const changed = { ...editable.enquiry, message: "Updated" };
      const result = await api("/api/enquiry/edit", { method: "PATCH", token: f.token, body: { revision: 1, enquiry: changed } });
      assert.equal(result.status, 200);
      assert.equal((await result.json()).revision, 2);
      const after = db.prepare("SELECT * FROM enquiries WHERE id = ?").get(f.id);
      assert.equal(after.id, stored.id);
      assert.equal(after.created_at, stored.created_at);
      assert.equal(JSON.parse(after.form_data).message, "Updated");
      assert.equal((await api("/api/enquiry/edit", { method: "PATCH", token: f.token, body: { revision: 1, enquiry: changed } })).status, 409);
      assert.equal((await api("/api/enquiry/edit", { method: "PATCH", token: f.token, body: { revision: 2, enquiry: { ...changed, email: "other@example.test" } } })).status, 400);
      assert.equal((await api("/api/enquiry/edit")).status, 401);
      assert.equal((await api("/api/enquiry/edit", { method: "PATCH", body: {} })).status, 401);
      assert.equal((await api("/api/enquiry", { method: "PUT" })).status, 405);
    });

    await t.test("valid PNG/PDF creation, integrity, headers and private permissions", async () => {
      const f = await fixture([pngFile, pdfFile]);
      for (const row of rows(f)) {
        const response = await download(f, row.id);
        assert.equal(response.status, 200);
        assert.deepEqual(Buffer.from(await response.arrayBuffer()), row.mime_type === "application/pdf" ? pdf : png);
        assert.equal(response.headers.get("content-type"), row.mime_type);
        assert.equal(response.headers.get("content-length"), String(row.size));
        assert.equal(response.headers.get("cache-control"), "no-store");
        assert.equal(response.headers.get("x-content-type-options"), "nosniff");
        const disposition = response.headers.get("content-disposition");
        assert.ok(disposition.startsWith("attachment;"));
        assert.ok(!disposition.includes(row.stored_name));
        assert.equal(lstatSync(row.storage_path).mode & 0o777, 0o600);
      }
      assert.equal(lstatSync(uploads).mode & 0o777, 0o700);
    });

    await t.test("missing, malformed, unknown and expired authorization", async () => {
      const f = await fixture([pngFile]);
      const path = `/api/enquiry/attachments/${rows(f)[0].id}`;
      assert.equal((await api(path)).status, 401);
      assert.equal((await api(path, { headers: { Authorization: "Bearer invalid" } })).status, 401);
      assert.equal((await api(path, { token: randomBytes(32).toString("hex") })).status, 401);
      db.prepare("UPDATE enquiries SET token_expires_at = ? WHERE id = ?").run(Date.now() - 1, f.id);
      assert.equal((await api(path, { token: f.token })).status, 401);
      assert.equal((await add(f)).status, 401);
      assert.equal((await remove(f, rows(f)[0].id)).status, 401);
      assert.equal((await api("/api/enquiry/edit", { token: f.token })).status, 401);
      assert.equal((await api("/api/enquiry/edit", { token: f.token, method: "PATCH", body: { revision: 1, enquiry } })).status, 401);
    });

    await t.test("ownership, invalid UUID, unknown attachment and method protection", async () => {
      const a = await fixture([pngFile]);
      const b = await fixture();
      const row = rows(a)[0];
      assert.equal((await download(b, row.id)).status, 404);
      assert.equal((await remove(b, row.id)).status, 404);
      assert.equal(rows(a).length, 1);
      assert.equal(revision(b), 1);
      assert.equal((await download(a, "invalid")).status, 404);
      assert.equal((await download(a, randomUUID())).status, 404);
      const response = await api(`/api/enquiry/attachments/${row.id}`, { method: "PUT" });
      assert.equal(response.status, 405);
      assert.equal(response.headers.get("allow"), "GET, DELETE");
      assert.equal((await api("/api/enquiry/attachments")).status, 405);
      assert.equal((await api(`/data/uploads/${row.stored_name}`)).status, 404);
    });

    await t.test("missing file, traversal, symlink and non-regular file rejection", async () => {
      const f = await fixture([pngFile]);
      const row = rows(f)[0];
      const held = join(root, "held.png");
      renameSync(row.storage_path, held);
      assert.equal((await download(f, row.id)).status, 404);
      symlinkSync(held, row.storage_path);
      assert.equal((await download(f, row.id)).status, 404);
      rmSync(row.storage_path);
      mkdirSync(row.storage_path);
      assert.equal((await download(f, row.id)).status, 404);
      rmSync(row.storage_path, { recursive: true });
      renameSync(held, row.storage_path);
      db.prepare("UPDATE attachments SET storage_path = ? WHERE id = ?").run(held, row.id);
      const response = await download(f, row.id);
      assert.equal(response.status, 404);
      assert.ok(!(await response.text()).includes(root));
      db.prepare("UPDATE attachments SET storage_path = ? WHERE id = ?").run(row.storage_path, row.id);
      // A symlink replacing the upload directory must also be refused.
      const moved = join(root, "moved-uploads");
      renameSync(uploads, moved);
      symlinkSync(moved, uploads);
      assert.equal((await download(f, row.id)).status, 500);
      rmSync(uploads);
      renameSync(moved, uploads);
    });

    await t.test("safe ASCII and UTF-8 download filenames", async () => {
      const f = await fixture([pdfFile]);
      const row = rows(f)[0];
      db.prepare("UPDATE attachments SET original_name = ? WHERE id = ?")
        .run('résumé "draft"\r\nX-Evil: yes.pdf', row.id);
      const response = await download(f, row.id);
      assert.equal(response.status, 200);
      const header = response.headers.get("content-disposition");
      assert.ok(header.includes("filename*=UTF-8''r%C3%A9sum%C3%A9"));
      assert.ok(!header.includes("\r") && !header.includes("\n"));
      assert.equal(response.headers.get("x-evil"), null);
      await response.arrayBuffer();
    });

    await t.test("addition preserves enquiry and prior attachments; removal changes revision", async () => {
      const f = await fixture([pngFile]);
      const original = rows(f)[0];
      const before = db.prepare("SELECT * FROM enquiries WHERE id = ?").get(f.id);
      const response = await add(f, 1, [pdfFile]);
      assert.equal(response.status, 200);
      const updated = await response.json();
      assert.equal(updated.revision, 2);
      assert.equal(updated.attachments.length, 2);
      assert.ok(!JSON.stringify(updated).includes("storagePath"));
      const added = rows(f).find(row => row.id !== original.id);
      assert.equal((await download(f, added.id)).status, 200);
      assert.equal((await remove(f, original.id, 1)).status, 409);
      assert.equal((await remove(f, original.id, 2)).status, 200);
      assert.equal(revision(f), 3);
      assert.equal(existsSync(original.storage_path), false);
      assert.equal(rows(f).length, 1);
      assert.equal((await download(f, original.id)).status, 404);
      const after = db.prepare("SELECT * FROM enquiries WHERE id = ?").get(f.id);
      assert.equal(after.form_data, before.form_data);
      assert.equal(after.created_at, before.created_at);
      assert.equal(after.id, before.id);
    });

    await t.test("revision validation, empty additions and failed upload cleanup", async () => {
      const f = await fixture([pngFile]);
      for (const rev of ["1", 0, 1.5, null]) {
        const before = files();
        assert.equal((await add(f, rev)).status, 400);
        assert.deepEqual(files(), before);
      }
      assert.equal((await add(f, 1, [])).status, 400);
      assert.equal((await add(f)).status, 200);
      const before = files();
      assert.equal((await add(f, 1)).status, 409);
      assert.deepEqual(files(), before);
      assert.equal((await remove(f, rows(f)[0].id, "2")).status, 400);
      assert.equal(revision(f), 2);
    });

    await t.test("multipart contract errors and unauthenticated uploads create no files", async () => {
      const f = await fixture();
      const before = files();
      const response = await api("/api/enquiry/attachments", {
        token: f.token, method: "POST", headers: { "Content-Type": "multipart/form-data" }, body: new FormData()
      });
      assert.equal(response.status, 400);
      const missingRevision = new FormData();
      missingRevision.append("attachments", new Blob([png], { type: "image/png" }), "sample.png");
      assert.equal((await api("/api/enquiry/attachments", { token: f.token, method: "POST", body: missingRevision })).status, 400);
      assert.equal((await api("/api/enquiry/attachments", { method: "POST", body: multipart(1) })).status, 401);
      assert.equal((await api("/api/enquiry/attachments", { token: f.token, method: "POST", body: {} })).status, 415);
      const invalidEnquiry = multipart(null, [pngFile], true);
      invalidEnquiry.set("enquiry", JSON.stringify({ email: enquiry.email }));
      assert.equal((await api("/api/enquiry", { method: "POST", body: invalidEnquiry })).status, 400);
      assert.deepEqual(files(), before);
      assert.equal(rows(f).length, 0);
      assert.equal(revision(f), 1);
    });

    await t.test("unsupported extension, MIME mismatch and fake signature rejection", async () => {
      const f = await fixture();
      for (const file of [
        { data: "plain text", name: "bad.txt", type: "text/plain" },
        { data: png, name: "bad.png", type: "application/pdf" },
        { data: "not a PDF", name: "bad.pdf", type: "application/pdf" },
        { data: "not a PNG", name: "bad.png", type: "image/png" }
      ]) {
        const before = files();
        assert.equal((await add(f, 1, [file])).status, 415);
        assert.deepEqual(files(), before);
        assert.equal(rows(f).length, 0);
      }
    });

    await t.test("10 MB boundary accepted and oversize rejected without leftovers", async () => {
      const f = await fixture();
      const data = Buffer.alloc(10 * 1024 * 1024);
      png.copy(data);
      assert.equal((await add(f, 1, [{ ...pngFile, data }])).status, 200);
      const before = files();
      assert.equal((await add(f, 2, [{ ...pngFile, data: Buffer.concat([data, Buffer.from([0])]) }])).status, 413);
      assert.deepEqual(files(), before);
      assert.equal(revision(f), 2);
    });

    await t.test("five-attachment final limit and per-request creation limit", async () => {
      const f = await fixture([pngFile, pngFile, pngFile, pngFile]);
      assert.equal((await add(f)).status, 200);
      assert.equal(rows(f).length, 5);
      const before = files();
      assert.equal((await add(f)).status, 413);
      assert.deepEqual(files(), before);
      const response = await api("/api/enquiry", { method: "POST", body: multipart(null, Array(6).fill(pngFile), true) });
      assert.equal(response.status, 413);
      assert.deepEqual(files(), before);
    });

    await t.test("combined stored and incoming byte limit checked within transaction", async () => {
      const f = await fixture([pngFile, pngFile, pngFile, pngFile]);
      // Deliberately corrupt legacy metadata to independently exercise aggregate
      // accounting; normal five-by-ten-MB files already imply the same bound.
      db.prepare("UPDATE attachments SET size = ? WHERE enquiry_id = ?").run(13 * 1024 * 1024, f.id);
      const before = files();
      assert.equal((await add(f)).status, 413);
      assert.deepEqual(files(), before);
      assert.equal(revision(f), 1);
      db.prepare("UPDATE attachments SET size = ? WHERE enquiry_id = ?").run(png.length, f.id);
    });

    await t.test("concurrent additions cannot bypass revision or attachment limits", async () => {
      const f = await fixture(Array(4).fill(pngFile));
      const before = files().length;
      const results = await Promise.all([add(f, 1), add(f, 1)]);
      assert.deepEqual(results.map(response => response.status).sort(), [200, 409]);
      assert.equal(rows(f).length, 5);
      assert.equal(files().length, before + 1);
      assert.equal(revision(f), 2);
    });

    await t.test("insertion failure rolls back revision and removes uploaded files", async () => {
      const f = await fixture();
      const before = files();
      db.exec("CREATE TRIGGER test_fail_insert BEFORE INSERT ON attachments BEGIN SELECT RAISE(ABORT, 'test failure'); END;");
      try {
        assert.equal((await add(f)).status, 500);
        assert.deepEqual(files(), before);
        assert.equal(rows(f).length, 0);
        assert.equal(revision(f), 1);
        assert.equal((await api("/api/enquiry", { method: "POST", body: multipart(null, [pngFile], true) })).status, 500);
        assert.deepEqual(files(), before);
      } finally { db.exec("DROP TRIGGER test_fail_insert;"); }
    });

    await t.test("removal rollback never deletes referenced physical files", async () => {
      const f = await fixture([pngFile]);
      const row = rows(f)[0];
      db.exec("CREATE TRIGGER test_fail_delete BEFORE DELETE ON attachments BEGIN SELECT RAISE(ABORT, 'test failure'); END;");
      try {
        assert.equal((await remove(f, row.id)).status, 500);
        assert.deepEqual(readFileSync(row.storage_path), png);
        assert.equal(rows(f).length, 1);
        assert.equal(revision(f), 1);
        assert.equal(db.prepare("SELECT COUNT(*) AS count FROM attachment_cleanup").get().count, 0);
      } finally { db.exec("DROP TRIGGER test_fail_delete;"); }
    });

    await t.test("filesystem cleanup failure is durable and retried on restart", async () => {
      const f = await fixture([pngFile]);
      const row = rows(f)[0];
      const held = join(root, "deferred.png");
      renameSync(row.storage_path, held);
      mkdirSync(row.storage_path);
      assert.equal((await remove(f, row.id)).status, 200);
      assert.equal(rows(f).length, 0);
      assert.equal(revision(f), 2);
      assert.equal(db.prepare("SELECT COUNT(*) AS count FROM attachment_cleanup").get().count, 1);
      rmSync(row.storage_path, { recursive: true });
      renameSync(held, row.storage_path);
      await stop();
      await start();
      assert.equal(existsSync(row.storage_path), false);
      assert.equal(db.prepare("SELECT COUNT(*) AS count FROM attachment_cleanup").get().count, 0);
    });

    await t.test("missing physical file removal remains consistent", async () => {
      const f = await fixture([pngFile]);
      const row = rows(f)[0];
      rmSync(row.storage_path);
      assert.equal((await remove(f, row.id)).status, 200);
      assert.equal(rows(f).length, 0);
      assert.equal(db.prepare("SELECT COUNT(*) AS count FROM attachment_cleanup").get().count, 0);
    });

    await t.test("aborted upload and disconnected download leave server healthy", async () => {
      const f = await fixture();
      const before = files();
      await new Promise(resolve => {
        const req = request(`${base}/api/enquiry/attachments`, {
          method: "POST", headers: { Authorization: `Bearer ${f.token}`, "Content-Type": "multipart/form-data; boundary=aborted" }
        });
        req.on("error", () => resolve());
        req.write('--aborted\r\nContent-Disposition: form-data; name="revision"\r\n\r\n1\r\n--aborted\r\nContent-Disposition: form-data; name="attachments"; filename="sample.png"\r\nContent-Type: image/png\r\n\r\n');
        req.write(png);
        setTimeout(() => req.destroy(), 50);
      });
      for (let i = 0; i < 100 && JSON.stringify(files()) !== JSON.stringify(before); i++) await pause(20);
      assert.deepEqual(files(), before);
      assert.equal(rows(f).length, 0);
      const data = Buffer.alloc(10 * 1024 * 1024);
      png.copy(data);
      assert.equal((await add(f, 1, [{ ...pngFile, data }])).status, 200);
      await new Promise((resolve, reject) => {
        const req = request(`${base}/api/enquiry/attachments/${rows(f)[0].id}`, { headers: { Authorization: `Bearer ${f.token}` } }, res => {
          res.once("data", () => { res.destroy(); resolve(); });
        });
        req.on("error", reject);
        req.end();
      });
      assert.equal((await api("/api/health")).status, 200);
    });

    await t.test("database and filesystem contain only matching managed attachments", async () => {
      const all = db.prepare("SELECT * FROM attachments").all();
      assert.deepEqual(files(), all.map(row => row.stored_name).sort());
      for (const row of all) {
        assert.ok(existsSync(row.storage_path));
        assert.equal(lstatSync(row.storage_path).size, row.size);
      }
      assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(), []);
      assert.equal(db.prepare("PRAGMA integrity_check").get().integrity_check, "ok");
      assert.ok(!/Bearer [a-f0-9]{64}|\b[a-f0-9]{64}\b/i.test(logs));
    });
  } finally {
    await stop();
    db?.close();
    // This path is created by this test only; never touch the real backend data.
    rmSync(root, { recursive: true, force: true });
  }
});
