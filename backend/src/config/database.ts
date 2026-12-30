import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";

const databasePath = resolve(
  process.env.DATABASE_PATH || "./data/enquiries.db"
);

mkdirSync(dirname(databasePath), {
  recursive: true
});

export const db = new DatabaseSync(databasePath);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  PRAGMA busy_timeout = 5000;
`);

console.log("[DATABASE] SQLite connected");
console.log(`[DATABASE] Path: ${databasePath}`);

export function initializeDatabase(): void {

  db.exec(`
    CREATE TABLE IF NOT EXISTS enquiries (
      id TEXT PRIMARY KEY,
      client_email TEXT NOT NULL,
      form_data TEXT NOT NULL
        CHECK (json_valid(form_data)),
      edit_token_hash TEXT NOT NULL UNIQUE,
      token_expires_at INTEGER NOT NULL,
      revision INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
        DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL
        DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS attachments (
      id TEXT PRIMARY KEY,
      enquiry_id TEXT NOT NULL,
      original_name TEXT NOT NULL,
      stored_name TEXT NOT NULL UNIQUE,
      mime_type TEXT NOT NULL,
      size INTEGER NOT NULL,
      storage_path TEXT NOT NULL,
      created_at TEXT NOT NULL
        DEFAULT CURRENT_TIMESTAMP,

      FOREIGN KEY (enquiry_id)
        REFERENCES enquiries(id)
        ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS
      idx_attachments_enquiry_id
      ON attachments(enquiry_id);

    CREATE INDEX IF NOT EXISTS
      idx_enquiries_client_email
      ON enquiries(client_email);

    CREATE TABLE IF NOT EXISTS attachment_cleanup (
      stored_name TEXT PRIMARY KEY,
      storage_path TEXT NOT NULL
    );
  `);

  console.log("[DATABASE] Enquiries table ready");
  console.log("[DATABASE] Attachments table ready");
}
