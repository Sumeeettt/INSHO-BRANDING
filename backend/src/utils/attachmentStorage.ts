import {
  closeSync,
  constants,
  fstatSync,
  lstatSync,
  mkdirSync,
  openSync,
  realpathSync,
  unlinkSync
} from "node:fs";
import { join, resolve } from "node:path";

import { db } from "../config/database.js";
import { RequestBodyError } from "./bodyParser.js";

type StorageLocation = {
  storedName: string;
  storagePath: string;
};

export function getUploadDirectory(): string {
  const directory = resolve(
    process.env.UPLOAD_DIRECTORY || "./data/uploads"
  );
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  if (!lstatSync(directory).isDirectory()) {
    throw new Error("Invalid upload directory");
  }
  return directory;
}

// All managed files are direct children, never paths supplied by a client.
function privateFilePath(file: StorageLocation): string {
  const directory = getUploadDirectory();
  if (
    !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}\.(jpg|jpeg|png|webp|pdf)$/i.test(file.storedName) ||
    resolve(file.storagePath) !== join(directory, file.storedName)
  ) {
    throw new RequestBodyError("Attachment not found", 404);
  }
  return join(realpathSync(directory), file.storedName);
}

export function openPrivateAttachment(file: StorageLocation): {
  fd: number;
  size: number;
} {
  let fd: number | undefined;
  try {
    const path = privateFilePath(file);
    // No nested paths; O_NOFOLLOW rejects the final symlink. O_NONBLOCK
    // prevents a substituted FIFO from blocking before the regular-file check.
    fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
    const stat = fstatSync(fd);
    const current = lstatSync(privateFilePath(file));
    if (!stat.isFile() || !current.isFile() ||
      stat.ino !== current.ino || stat.dev !== current.dev) {
      throw new RequestBodyError("Attachment not found", 404);
    }
    return { fd, size: stat.size };
  } catch (error) {
    if (fd !== undefined) closeSync(fd);
    const code = (error as NodeJS.ErrnoException).code;
    if (["ENOENT", "ENOTDIR", "ELOOP", "EACCES", "EPERM"].includes(code || "")) {
      throw new RequestBodyError("Attachment not found", 404);
    }
    throw error;
  }
}

// Queue entries commit with metadata removal. Never unlink before that commit.
// Retained entries are retried on startup and after subsequent removals.
export function cleanupRemovedAttachments(): void {
  const pending = db.prepare(`
    SELECT stored_name AS storedName, storage_path AS storagePath
    FROM attachment_cleanup
  `).all() as unknown as StorageLocation[];

  for (const file of pending) {
    let started = false;
    try {
      db.exec("BEGIN IMMEDIATE");
      started = true;
      const referenced = db.prepare(`
        SELECT 1 FROM attachments WHERE stored_name = ? OR storage_path = ?
      `).get(file.storedName, file.storagePath);
      if (referenced) throw new Error("Attachment is still referenced");
      const path = privateFilePath(file);
      try {
        // Unlink removes the directory entry itself, never a symlink target.
        unlinkSync(path);
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      }
      db.prepare("DELETE FROM attachment_cleanup WHERE stored_name = ?")
        .run(file.storedName);
      db.exec("COMMIT");
      started = false;
    } catch {
      if (started) db.exec("ROLLBACK");
      console.error("[UPLOAD] Deferred attachment cleanup; retry on restart");
    }
  }
}
