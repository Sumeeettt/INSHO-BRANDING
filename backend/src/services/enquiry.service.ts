import { randomUUID } from "node:crypto";

import { db } from "../config/database.js";

import {
  EDIT_TOKEN_EXPIRY_DAYS,
  MAX_ATTACHMENTS,
  MAX_ATTACHMENT_BYTES,
  MAX_TOTAL_ATTACHMENT_BYTES,
  MAX_JSON_BYTES
} from "../config/limits.js";

import {
  generateEditToken,
  hashToken,
  generateTokenExpiry
} from "../utils/token.js";

import {
  cleanupUploads,
  type UploadedFile
} from "../utils/multipartParser.js";

import { RequestBodyError } from "../utils/bodyParser.js";
import { cleanupRemovedAttachments } from "../utils/attachmentStorage.js";

import type {
  ContactEnquiry,
  FormValue,
  EventDetails
} from "../types/enquiry.js";


// Service response

export interface CreatedEnquiry {
  enquiryId: string;
  editToken: string;
  tokenExpiresAt: number;
  revision: number;
  createdAt: string;
}

import type {
  EnquiryRecord,
  AttachmentSummary,
  EditableEnquiry,
  UpdatedEnquiry
} from "../types/enquiry.js";
import type {
  DownloadableAttachment,
  ModifiedAttachments
} from "../types/enquiry.js";


// Validation configuration

const MAX_NAME_LENGTH = 150;
const MAX_EMAIL_LENGTH = 254;
const MAX_MESSAGE_LENGTH = 20000;
const MAX_STRING_LENGTH = 20000;
const MAX_OBJECT_KEYS = 100;
const MAX_ARRAY_ITEMS = 100;
const MAX_NESTING_DEPTH = 8;
const MAX_TOTAL_NODES = 5000;

const blockedKeys = new Set([
  "__proto__",
  "constructor",
  "prototype"
]);


// Check whether a value is a plain object

function isObject(
  value: unknown
): value is Record<string, unknown> {

  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value)
  ) {
    return false;
  }

  const prototype = Object.getPrototypeOf(value);

  return prototype === Object.prototype ||
    prototype === null;
}


// Validate required text fields

function requiredString(
  value: unknown,
  field: string,
  maxLength: number
): string {

  if (typeof value !== "string") {
    throw new RequestBodyError(
      `${field} must be a string`,
      400
    );
  }

  const cleaned = value.trim();

  if (!cleaned) {
    throw new RequestBodyError(
      `${field} is required`,
      400
    );
  }

  if (cleaned.length > maxLength) {
    throw new RequestBodyError(
      `${field} exceeds maximum length`,
      400
    );
  }

  return cleaned;
}


// Validate optional text fields

function optionalString(
  value: unknown,
  field: string,
  maxLength: number
): string | undefined {

  if (value === undefined || value === null) {
    return undefined;
  }

  if (typeof value !== "string") {
    throw new RequestBodyError(
      `${field} must be a string`,
      400
    );
  }

  const cleaned = value.trim();

  if (cleaned.length > maxLength) {
    throw new RequestBodyError(
      `${field} exceeds maximum length`,
      400
    );
  }

  return cleaned || undefined;
}


// Validate email format

function validateEmail(value: unknown): string {

  const email = requiredString(
    value,
    "Email",
    MAX_EMAIL_LENGTH
  );

  const emailPattern =
    /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

  if (!emailPattern.test(email)) {
    throw new RequestBodyError(
      "Invalid email address",
      400
    );
  }

  return email;
}


// Validate flexible JSON values

function validateFormValue(
  value: unknown,
  budget: { nodes: number },
  depth = 0
): FormValue {

  budget.nodes++;

  if (
    depth > MAX_NESTING_DEPTH ||
    budget.nodes > MAX_TOTAL_NODES
  ) {
    throw new RequestBodyError(
      "Form data is too complex",
      400
    );
  }

  if (value === null) {
    return null;
  }

  if (typeof value === "string") {

    if (value.length > MAX_STRING_LENGTH) {
      throw new RequestBodyError(
        "Form field exceeds maximum length",
        400
      );
    }

    return value;
  }

  if (typeof value === "number") {

    if (!Number.isFinite(value)) {
      throw new RequestBodyError(
        "Invalid numeric value",
        400
      );
    }

    return value;
  }

  if (typeof value === "boolean") {
    return value;
  }

  if (Array.isArray(value)) {

    if (value.length > MAX_ARRAY_ITEMS) {
      throw new RequestBodyError(
        "Too many array items",
        400
      );
    }

    return value.map(item =>
      validateFormValue(item, budget, depth + 1)
    );
  }

  if (isObject(value)) {

    const entries = Object.entries(value);

    if (entries.length > MAX_OBJECT_KEYS) {
      throw new RequestBodyError(
        "Too many form fields",
        400
      );
    }

    const result: Record<string, FormValue> =
      Object.create(null);

    for (const [key, item] of entries) {

      if (
        blockedKeys.has(key) ||
        !key.trim() ||
        key.length > 100
      ) {
        throw new RequestBodyError(
          "Invalid form field name",
          400
        );
      }

      result[key] = validateFormValue(
        item,
        budget,
        depth + 1
      );
    }

    return result;
  }

  throw new RequestBodyError(
    "Unsupported form value",
    400
  );
}


// Validate complete enquiry

export function validateEnquiry(
  input: unknown
): ContactEnquiry {

  if (!isObject(input)) {
    throw new RequestBodyError(
      "Invalid enquiry data",
      400
    );
  }

  const budget = { nodes: 0 };

  const validated = validateFormValue(
    input,
    budget
  ) as Record<string, FormValue>;

  const name = requiredString(
    validated.name,
    "Name",
    MAX_NAME_LENGTH
  );

  const email = validateEmail(validated.email);

  const message = requiredString(
    validated.message,
    "Message",
    MAX_MESSAGE_LENGTH
  );

  const company = optionalString(
    validated.company,
    "Company",
    200
  );

  const phone = optionalString(
    validated.phone,
    "Phone",
    50
  );

  let enquiryTypes: string[] | undefined;

  if (validated.enquiryTypes !== undefined) {

    if (
      !Array.isArray(validated.enquiryTypes) ||
      validated.enquiryTypes.length > 20
    ) {
      throw new RequestBodyError(
        "Invalid enquiry types",
        400
      );
    }

    enquiryTypes = [
      ...new Set(
        validated.enquiryTypes.map(item =>
          requiredString(
            item,
            "Enquiry type",
            100
          )
        )
      )
    ];
  }

  let eventDetails: EventDetails | undefined;

  if (validated.eventDetails !== undefined) {

    if (!isObject(validated.eventDetails)) {
      throw new RequestBodyError(
        "Invalid event details",
        400
      );
    }

    eventDetails =
      validated.eventDetails as EventDetails;
  }

  const additionalFields:
    Record<string, FormValue> =
      Object.create(null);

  if (validated.additionalFields !== undefined) {

    if (!isObject(validated.additionalFields)) {
      throw new RequestBodyError(
        "Invalid additional fields",
        400
      );
    }

    Object.assign(
      additionalFields,
      validated.additionalFields
    );
  }

  // Preserve future frontend fields

  const knownFields = new Set([
    "name",
    "email",
    "message",
    "company",
    "phone",
    "enquiryTypes",
    "eventDetails",
    "additionalFields"
  ]);

  for (const [key, value] of Object.entries(validated)) {

    if (!knownFields.has(key)) {

      if (Object.hasOwn(additionalFields, key)) {
        throw new RequestBodyError(
          "Duplicate additional field",
          400
        );
      }

      additionalFields[key] = value;
    }
  }

  const enquiry: ContactEnquiry = {
    name,
    email,
    message
  };

  if (company !== undefined) {
    enquiry.company = company;
  }

  if (phone !== undefined) {
    enquiry.phone = phone;
  }

  if (enquiryTypes !== undefined) {
    enquiry.enquiryTypes = enquiryTypes;
  }

  if (eventDetails !== undefined) {
    enquiry.eventDetails = eventDetails;
  }

  if (Object.keys(additionalFields).length > 0) {
    enquiry.additionalFields = additionalFields;
  }

  const serialized = JSON.stringify(enquiry);

  if (
    Buffer.byteLength(serialized, "utf8")
    > MAX_JSON_BYTES
  ) {
    throw new RequestBodyError(
      "Enquiry data is too large",
      413
    );
  }

  return enquiry;
}


// Create and store enquiry

export async function createEnquiry(
  input: unknown,
  attachments: readonly UploadedFile[] = []
): Promise<CreatedEnquiry> {

  let transactionStarted = false;

  try {

    const enquiry = validateEnquiry(input);

    const enquiryId = randomUUID();

    const editToken = generateEditToken();

    const editTokenHash = hashToken(editToken);

    const tokenExpiresAt = generateTokenExpiry(
      EDIT_TOKEN_EXPIRY_DAYS
    );

    const createdAt = new Date().toISOString();

    const formData = JSON.stringify(enquiry);

    // Start database transaction

    db.exec("BEGIN IMMEDIATE");

    transactionStarted = true;

    const insertEnquiry = db.prepare(`
      INSERT INTO enquiries (
        id,
        client_email,
        form_data,
        edit_token_hash,
        token_expires_at,
        revision,
        created_at,
        updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertEnquiry.run(
      enquiryId,
      enquiry.email,
      formData,
      editTokenHash,
      tokenExpiresAt,
      1,
      createdAt,
      createdAt
    );

    const insertAttachment = db.prepare(`
      INSERT INTO attachments (
        id,
        enquiry_id,
        original_name,
        stored_name,
        mime_type,
        size,
        storage_path
      )
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    for (const attachment of attachments) {

      insertAttachment.run(
        attachment.id,
        enquiryId,
        attachment.originalName,
        attachment.storedName,
        attachment.mimeType,
        attachment.size,
        attachment.storagePath
      );
    }

    // Commit database transaction

    db.exec("COMMIT");

    transactionStarted = false;

    console.log(
      `[ENQUIRY] Created: ${enquiryId}`
    );

    return {
      enquiryId,
      editToken,
      tokenExpiresAt,
      revision: 1,
      createdAt
    };

  } catch (error) {

    if (transactionStarted) {

      try {
        db.exec("ROLLBACK");
      } catch (rollbackError) {

        console.error(
          "[DATABASE] Rollback failed",
          rollbackError
        );

        // Preserve files if transaction state is uncertain.
        throw rollbackError;
      }
    }

    await cleanupUploads(attachments);

    throw error;
  }
}
export function authenticateEditToken(
  token: string
): EnquiryRecord {
  if (!/^[a-f0-9]{64}$/i.test(token)) {
    throw new RequestBodyError(
      "Invalid edit authorization",
      401
    );
  }

  const tokenHash = hashToken(token.toLowerCase());

  const record = db.prepare(`
    SELECT
      id,
      client_email,
      form_data,
      edit_token_hash,
      token_expires_at,
      revision,
      created_at,
      updated_at
    FROM enquiries
    WHERE edit_token_hash = ?
  `).get(tokenHash) as EnquiryRecord | undefined;

  if (!record) {
    throw new RequestBodyError(
      "Invalid or expired edit link",
      401
    );
  }

  if (record.token_expires_at <= Date.now()) {
    throw new RequestBodyError(
      "Invalid or expired edit link",
      401
    );
  }

  return record;
}
function getAttachmentSummaries(
  enquiryId: string
): AttachmentSummary[] {
  return db.prepare(`
    SELECT
      id,
      original_name AS originalName,
      mime_type AS mimeType,
      size
    FROM attachments
    WHERE enquiry_id = ?
    ORDER BY created_at ASC, id ASC
  `).all(enquiryId) as unknown as AttachmentSummary[];
}
export function getEditableEnquiry(
  token: string
): EditableEnquiry {
  const record = authenticateEditToken(token);

  const enquiry = JSON.parse(
    record.form_data
  ) as ContactEnquiry;

  const attachments = getAttachmentSummaries(
    record.id
  );

  return {
    enquiryId: record.id,
    enquiry,
    attachments,
    revision: record.revision,
    createdAt: record.created_at,
    updatedAt: record.updated_at,
    tokenExpiresAt: record.token_expires_at
  };
}
export function updateEnquiry(
  token: string,
  input: unknown
): UpdatedEnquiry {
  const record = authenticateEditToken(token);

  if (!isObject(input)) {
    throw new RequestBodyError(
      "Invalid update request",
      400
    );
  }

  const revision = input.revision;

  if (
    typeof revision !== "number" ||
    !Number.isSafeInteger(revision) ||
    revision < 1
  ) {
    throw new RequestBodyError(
      "Invalid revision number",
      400
    );
  }

  if (revision !== record.revision) {
    throw new RequestBodyError(
      "Enquiry has already been updated. Reload and try again.",
      409
    );
  }

  const enquiry = validateEnquiry(input.enquiry);

  // Prevent unauthorized email ownership changes.
  if (
    enquiry.email.toLowerCase() !==
    record.client_email.toLowerCase()
  ) {
    throw new RequestBodyError(
      "Client email cannot be changed",
      400
    );
  }

  enquiry.email = record.client_email;

  const updatedAt = new Date().toISOString();
  const nextRevision = record.revision + 1;

  const result = db.prepare(`
    UPDATE enquiries
    SET
      form_data = ?,
      revision = ?,
      updated_at = ?
    WHERE
      id = ?
      AND revision = ?
      AND edit_token_hash = ?
      AND token_expires_at > ?
  `).run(
    JSON.stringify(enquiry),
    nextRevision,
    updatedAt,
    record.id,
    revision,
    record.edit_token_hash,
    Date.now()
  );

  if (result.changes !== 1) {
    throw new RequestBodyError(
      "Enquiry has changed or authorization has expired",
      409
    );
  }

  console.log(
    `[ENQUIRY] Updated: ${record.id}, revision: ${nextRevision}`
  );

  return {
    enquiryId: record.id,
    revision: nextRevision,
    updatedAt
  };
}

export function getDownloadableAttachment(
  token: string,
  attachmentId: string
): DownloadableAttachment {
  const record = authenticateEditToken(token);
  return ownedAttachment(record.id, attachmentId);
}

function ownedAttachment(
  enquiryId: string,
  attachmentId: string
): DownloadableAttachment {
  if (!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(attachmentId)) {
    throw new RequestBodyError("Attachment not found", 404);
  }
  const attachment = db.prepare(`
    SELECT id, enquiry_id AS enquiryId, original_name AS originalName,
      stored_name AS storedName, mime_type AS mimeType, size,
      storage_path AS storagePath
    FROM attachments WHERE id = ? AND enquiry_id = ?
  `).get(attachmentId.toLowerCase(), enquiryId) as DownloadableAttachment | undefined;
  if (!attachment) {
    throw new RequestBodyError("Attachment not found", 404);
  }
  return attachment;
}

function validateAttachmentRevision(record: EnquiryRecord, revision: unknown): void {
  if (typeof revision !== "number" || !Number.isSafeInteger(revision) || revision < 1) {
    throw new RequestBodyError("Invalid revision number", 400);
  }
  if (revision !== record.revision) {
    throw new RequestBodyError("Enquiry has already been updated. Reload and try again.", 409);
  }
}

// Synchronous work inside BEGIN IMMEDIATE serializes checks and writes, including
// against another backend process. Never await while this transaction is open.
function modifyAttachments(
  token: string,
  revision: unknown,
  modify: (record: EnquiryRecord) => void
): ModifiedAttachments {
  db.exec("BEGIN IMMEDIATE");
  try {
    const record = authenticateEditToken(token);
    validateAttachmentRevision(record, revision);
    modify(record);
    const updatedAt = new Date().toISOString();
    const nextRevision = record.revision + 1;
    db.prepare(`
      UPDATE enquiries SET revision = ?, updated_at = ? WHERE id = ?
    `).run(nextRevision, updatedAt, record.id);
    const attachments = getAttachmentSummaries(record.id);
    db.exec("COMMIT");
    return { enquiryId: record.id, revision: nextRevision, updatedAt, attachments };
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export async function addEnquiryAttachments(
  token: string,
  revision: unknown,
  attachments: readonly UploadedFile[]
): Promise<ModifiedAttachments> {
  try {
    return modifyAttachments(token, revision, record => {
      if (attachments.length === 0) {
        throw new RequestBodyError("At least one attachment is required", 400);
      }
      const existing = db.prepare(`
        SELECT COUNT(*) AS count, COALESCE(SUM(size), 0) AS size
        FROM attachments WHERE enquiry_id = ?
      `).get(record.id) as { count: number; size: number };
      if (existing.count + attachments.length > MAX_ATTACHMENTS) {
        throw new RequestBodyError("Maximum five attachments allowed", 413);
      }
      const addedSize = attachments.reduce((sum, file) => sum + file.size, 0);
      if (attachments.some(file => file.size > MAX_ATTACHMENT_BYTES) ||
        existing.size + addedSize > MAX_TOTAL_ATTACHMENT_BYTES) {
        throw new RequestBodyError("Attachment size limit exceeded", 413);
      }
      const insert = db.prepare(`
        INSERT INTO attachments
          (id, enquiry_id, original_name, stored_name, mime_type, size, storage_path)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      for (const file of attachments) {
        insert.run(file.id, record.id, file.originalName, file.storedName,
          file.mimeType, file.size, file.storagePath);
      }
    });
  } catch (error) {
    // If rollback failed, do not risk deleting files with committed metadata.
    if (!db.isTransaction) {
      const unreferenced = attachments.filter(file => !db.prepare(
        "SELECT 1 FROM attachments WHERE stored_name = ? OR storage_path = ?"
      ).get(file.storedName, file.storagePath));
      await cleanupUploads(unreferenced);
    }
    throw error;
  }
}

export function removeEnquiryAttachment(
  token: string,
  attachmentId: string,
  input: unknown
): ModifiedAttachments {
  authenticateEditToken(token);
  if (!isObject(input)) {
    throw new RequestBodyError("Invalid removal request", 400);
  }
  const result = modifyAttachments(token, input.revision, record => {
    const file = ownedAttachment(record.id, attachmentId);
    db.prepare(`
      INSERT INTO attachment_cleanup (stored_name, storage_path) VALUES (?, ?)
    `).run(file.storedName, file.storagePath);
    db.prepare("DELETE FROM attachments WHERE id = ? AND enquiry_id = ?")
      .run(file.id, record.id);
  });
  cleanupRemovedAttachments();
  return result;
}
