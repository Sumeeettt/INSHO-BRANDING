import Busboy from "busboy";

import type { IncomingMessage } from "node:http";

import { randomUUID } from "node:crypto";

import { createWriteStream } from "node:fs";

import {
  unlink,
  open
} from "node:fs/promises";

import {
  extname,
  basename,
  join
} from "node:path";

import { Transform } from "node:stream";

import { pipeline } from "node:stream/promises";

import {
  MAX_ATTACHMENTS,
  MAX_ATTACHMENT_BYTES,
  MAX_TOTAL_ATTACHMENT_BYTES,
  MAX_JSON_BYTES
} from "../config/limits.js";

import { RequestBodyError } from "./bodyParser.js";
import { getUploadDirectory } from "./attachmentStorage.js";


export interface UploadedFile {
  id: string;
  originalName: string;
  storedName: string;
  mimeType: string;
  size: number;
  storagePath: string;
}

export interface MultipartResult {
  enquiry: unknown;
  revision?: unknown;
  attachments: UploadedFile[];
}

const allowedFiles: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".pdf": "application/pdf"
};


// Basic file signature verification

async function verifyFileSignature(
  path: string,
  mimeType: string
): Promise<boolean> {

  const file = await open(path, "r");

  try {
    const header = Buffer.alloc(12);

    const { bytesRead } = await file.read(
      header, 0, 12, 0
    );

    if (mimeType === "image/jpeg") {
      return bytesRead >= 3 &&
        header[0] === 0xff &&
        header[1] === 0xd8 &&
        header[2] === 0xff;
    }

    if (mimeType === "image/png") {
      return bytesRead >= 8 &&
        header.subarray(0, 8).equals(
          Buffer.from([
            137, 80, 78, 71,
            13, 10, 26, 10
          ])
        );
    }

    if (mimeType === "image/webp") {
      return bytesRead >= 12 &&
        header.toString("ascii", 0, 4) === "RIFF" &&
        header.toString("ascii", 8, 12) === "WEBP";
    }

    if (mimeType === "application/pdf") {
      return bytesRead >= 5 &&
        header.toString("ascii", 0, 5) === "%PDF-";
    }

    return false;

  } finally {
    await file.close();
  }
}


// Remove files when a request fails

export async function cleanupUploads(
  files: readonly { storagePath: string }[]
): Promise<void> {

  await Promise.all(
    files.map(async file => {
      try {
        await unlink(file.storagePath);
      } catch (error) {
        if (
          (error as NodeJS.ErrnoException).code
          !== "ENOENT"
        ) {
          console.error("[UPLOAD] Cleanup failed");
        }
      }
    })
  );
}


// Main multipart parser

export async function parseMultipart(
  req: IncomingMessage,
  mode: "create" | "attachments" = "create"
): Promise<MultipartResult> {

  const contentType =
    req.headers["content-type"] || "";

  if (
    contentType.split(";")[0].trim().toLowerCase()
    !== "multipart/form-data"
  ) {
    throw new RequestBodyError(
      "Expected multipart/form-data",
      415
    );
  }

  const uploadDirectory = getUploadDirectory();

  const attachments: UploadedFile[] = [];

  const createdFiles: {
    storagePath: string
  }[] = [];

  const pendingWrites: Promise<void>[] = [];

  let enquiry: unknown;
  let enquiryReceived = false;
  let totalBytes = 0;
  let requestBytes = 0;
  let failure: Error | undefined;

  const maxRequestBytes =
    MAX_TOTAL_ATTACHMENT_BYTES +
    MAX_JSON_BYTES +
    64 * 1024;

  const fail = (error: Error) => {
    failure ??= error;
  };

  try {

    let parser: ReturnType<typeof Busboy>;
    try {
      parser = Busboy({
        headers: req.headers,
        limits: {
          files: MAX_ATTACHMENTS,
          fileSize: MAX_ATTACHMENT_BYTES + 1,
          fields: 1,
          fieldSize: MAX_JSON_BYTES,
          parts: MAX_ATTACHMENTS + 2
        }
      });
    } catch {
      throw new RequestBodyError("Invalid multipart request", 400);
    }

    parser.on("field", (name, value, info) => {

      if (
        name !== (mode === "create" ? "enquiry" : "revision") ||
        enquiryReceived
      ) {
        fail(new RequestBodyError(
          "Unexpected form field",
          400
        ));
        return;
      }

      enquiryReceived = true;

      if (info.valueTruncated) {
        fail(new RequestBodyError(
          "Enquiry data is too large",
          413
        ));
        return;
      }

      try {
        enquiry = JSON.parse(value);
      } catch {
        fail(new RequestBodyError(
          mode === "create" ? "Invalid enquiry JSON" : "Invalid revision number",
          400
        ));
      }
    });

    parser.on("file", (field, stream, info) => {

      // FIX 1: Validate filename before using it

      const filename = info.filename;

      if (!filename || !filename.trim()) {
        stream.resume();

        fail(new RequestBodyError(
          "Attachment filename is required",
          400
        ));

        return;
      }

      const extension =
        extname(filename).toLowerCase();

      const mimeType =
        allowedFiles[extension];

      if (
        field !== "attachments" ||
        !mimeType ||
        mimeType !== info.mimeType
      ) {
        stream.resume();

        fail(new RequestBodyError(
          "Unsupported attachment",
          415
        ));

        return;
      }

      const id = randomUUID();

      const storedName = `${id}${extension}`;

      const storagePath = join(
        uploadDirectory,
        storedName
      );

      // FIX 2: Use the validated filename

      const originalName = basename(
        filename
      ).slice(0, 255);

      let size = 0;

      createdFiles.push({ storagePath });

      const counter = new Transform({
        transform(chunk, _encoding, callback) {

          size += chunk.length;
          totalBytes += chunk.length;

          if (
            size > MAX_ATTACHMENT_BYTES ||
            totalBytes > MAX_TOTAL_ATTACHMENT_BYTES
          ) {
            fail(new RequestBodyError(
              "Attachment size limit exceeded",
              413
            ));
          }

          // Drain excess data without writing it.

          if (failure) {
            callback();
          } else {
            callback(null, chunk);
          }
        }
      });

      stream.on("limit", () => {
        fail(new RequestBodyError(
          "Attachment exceeds 10 MB",
          413
        ));
      });

      const task = pipeline(
        stream,
        counter,
        createWriteStream(storagePath, {
          flags: "wx",
          mode: 0o600
        })
      ).then(async () => {

        if (failure) return;

        if (size === 0 || stream.truncated) {
          throw new RequestBodyError(
            "Empty or incomplete attachment",
            400
          );
        }

        const valid = await verifyFileSignature(
          storagePath,
          mimeType
        );

        if (!valid) {
          throw new RequestBodyError(
            "Invalid file signature",
            415
          );
        }

        attachments.push({
          id,
          originalName,
          storedName,
          mimeType,
          size,
          storagePath
        });

      }).catch(error => {
        fail(error instanceof Error
          ? error
          : new Error("File upload failed"));
      });

      pendingWrites.push(task);
    });

    parser.on("filesLimit", () => {
      fail(new RequestBodyError(
        "Maximum five attachments allowed",
        413
      ));
    });

    parser.on("fieldsLimit", () => {
      fail(new RequestBodyError(
        "Too many form fields",
        400
      ));
    });

    parser.on("partsLimit", () => {
      fail(new RequestBodyError(
        "Too many multipart sections",
        413
      ));
    });

    const requestCounter = new Transform({
      transform(chunk, _encoding, callback) {

        requestBytes += chunk.length;

        if (requestBytes > maxRequestBytes) {
          callback(new RequestBodyError(
            "Request size limit exceeded",
            413
          ));
          return;
        }

        callback(null, chunk);
      }
    });

    await pipeline(
      req,
      requestCounter,
      parser
    );

    await Promise.all(pendingWrites);

    if (failure) {
      throw failure;
    }

    if (!enquiryReceived) {
      throw new RequestBodyError(
        mode === "create" ? "Enquiry data is required" : "Revision is required",
        400
      );
    }

    return {
      enquiry: mode === "create" ? enquiry : undefined,
      revision: mode === "attachments" ? enquiry : undefined,
      attachments
    };

  } catch (error) {

    await Promise.allSettled(pendingWrites);

    await cleanupUploads(createdFiles);

    throw error;
  }
}
