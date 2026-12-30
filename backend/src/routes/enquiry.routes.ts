import type {
  IncomingMessage,
  ServerResponse
} from "node:http";
import { closeSync, createReadStream } from "node:fs";
import { pipeline } from "node:stream/promises";
import { openPrivateAttachment } from "../utils/attachmentStorage.js";

import {
  parseBody,
  RequestBodyError
} from "../utils/bodyParser.js";

import {
  parseMultipart,
  type UploadedFile
} from "../utils/multipartParser.js";

import {
  createEnquiry,
  authenticateEditToken,
  getDownloadableAttachment,
  addEnquiryAttachments,
  removeEnquiryAttachment,
  getEditableEnquiry,
  updateEnquiry
} from "../services/enquiry.service.js";

import {
  extractEditToken
} from "../utils/auth.js";


// Standard JSON response

function sendJson(
  res: ServerResponse,
  statusCode: number,
  data: unknown
): void {

  if (res.destroyed || res.writableEnded) {
    return;
  }

  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff"
  });

  res.end(JSON.stringify(data));
}


// ==========================================
// POST /api/enquiry
// Create new enquiry
// ==========================================

export async function handleCreateEnquiry(
  req: IncomingMessage,
  res: ServerResponse
): Promise<void> {

  try {

    const contentType = (
      req.headers["content-type"] || ""
    ).split(";")[0].trim().toLowerCase();

    let enquiry: unknown;

    let attachments: UploadedFile[] = [];


    // JSON request

    if (contentType === "application/json") {

      enquiry = await parseBody(req);

    }


    // Multipart request

    else if (
      contentType === "multipart/form-data"
    ) {

      const result = await parseMultipart(req);

      enquiry = result.enquiry;

      attachments = result.attachments;

    }


    // Unsupported request

    else {

      throw new RequestBodyError(
        "Unsupported content type",
        415
      );

    }


    // Create enquiry

    const result = await createEnquiry(
      enquiry,
      attachments
    );


    // Email integration will be added later.
    // Never log or expose result.editToken.


    // Successful response

    sendJson(res, 201, {
      success: true,
      message: "Enquiry submitted successfully",
      enquiryId: result.enquiryId,
      revision: result.revision,
      createdAt: result.createdAt,
      attachmentCount: attachments.length
    });

  } catch (error) {

    if (error instanceof RequestBodyError) {

      sendJson(res, error.statusCode, {
        success: false,
        message: error.message
      });

      return;
    }

    console.error(
      "[ENQUIRY] Submission failed:",
      error
    );

    sendJson(res, 500, {
      success: false,
      message: "Unable to submit enquiry"
    });
  }
}


// ==========================================
// GET /api/enquiry/edit
// Retrieve existing enquiry
// ==========================================

export async function handleGetEnquiry(
  req: IncomingMessage,
  res: ServerResponse
): Promise<void> {

  try {

    // Extract authorization token

    const token = extractEditToken(req);


    // Authenticate and retrieve enquiry

    const result = getEditableEnquiry(token);


    // Successful response

    sendJson(res, 200, {
      success: true,
      ...result
    });

  } catch (error) {

    if (error instanceof RequestBodyError) {

      sendJson(res, error.statusCode, {
        success: false,
        message: error.message
      });

      return;
    }

    console.error(
      "[ENQUIRY] Retrieval failed:",
      error
    );

    sendJson(res, 500, {
      success: false,
      message: "Unable to retrieve enquiry"
    });
  }
}


// ==========================================
// PATCH /api/enquiry/edit
// Update existing enquiry
// ==========================================

export async function handleUpdateEnquiry(
  req: IncomingMessage,
  res: ServerResponse
): Promise<void> {

  try {

    // Extract authorization token

    const token = extractEditToken(req);


    // Parse update request

    authenticateEditToken(token);

    const input = await parseBody(req);


    // Authenticate and update enquiry

    const result = updateEnquiry(
      token,
      input
    );


    // Email update notification
    // will be integrated later.


    // Successful response

    sendJson(res, 200, {
      success: true,
      message: "Enquiry updated successfully",
      ...result
    });

  } catch (error) {

    if (error instanceof RequestBodyError) {

      sendJson(res, error.statusCode, {
        success: false,
        message: error.message
      });

      return;
    }

    console.error(
      "[ENQUIRY] Update failed:",
      error
    );

    sendJson(res, 500, {
      success: false,
      message: "Unable to update enquiry"
    });
  }
}

function attachmentError(res: ServerResponse, error: unknown): void {
  if (res.destroyed || res.writableEnded) return;
  if (res.headersSent) {
    res.destroy();
    return;
  }
  // Never include OS errors, storage paths, filenames or authorization in output.
  if (!(error instanceof RequestBodyError)) {
    console.error("[ATTACHMENT] Request failed");
  }
  res.removeHeader("Content-Disposition");
  res.removeHeader("Content-Length");
  sendJson(res, error instanceof RequestBodyError ? error.statusCode : 500, {
    success: false,
    message: error instanceof RequestBodyError ? error.message : "Unable to process attachment"
  });
}

export async function handleDownloadAttachment(
  req: IncomingMessage,
  res: ServerResponse,
  attachmentId: string
): Promise<void> {
  let fd: number | undefined;
  try {
    const file = getDownloadableAttachment(extractEditToken(req), attachmentId);
    const opened = openPrivateAttachment(file);
    fd = opened.fd;
    const name = file.originalName.toWellFormed()
      .replace(/[\x00-\x1f\x7f/\\]/g, "_") || "attachment";
    const fallback = name.replace(/[^\x20-\x7e]|["\\]/g, "_");
    const encoded = encodeURIComponent(name).replace(/[!'()*]/g,
      char => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);
    res.setHeader("Content-Type", file.mimeType);
    res.setHeader("Content-Length", opened.size);
    res.setHeader("Content-Disposition", `attachment; filename="${fallback}"; filename*=UTF-8''${encoded}`);
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    const stream = createReadStream("", { fd, autoClose: true });
    fd = undefined; // The stream now owns the descriptor.
    // Pipeline closes the file on disconnect and destroys a failed response.
    await pipeline(stream, res);
  } catch (error) {
    if (fd !== undefined) closeSync(fd);
    attachmentError(res, error);
  }
}

export async function handleAddAttachments(
  req: IncomingMessage,
  res: ServerResponse
): Promise<void> {
  try {
    const token = extractEditToken(req);
    authenticateEditToken(token);
    const result = await parseMultipart(req, "attachments");
    const updated = await addEnquiryAttachments(token, result.revision, result.attachments);
    sendJson(res, 200, { success: true, ...updated });
  } catch (error) {
    attachmentError(res, error);
  }
}

export async function handleRemoveAttachment(
  req: IncomingMessage,
  res: ServerResponse,
  attachmentId: string
): Promise<void> {
  try {
    const token = extractEditToken(req);
    authenticateEditToken(token);
    const input = await parseBody(req);
    const result = removeEnquiryAttachment(token, attachmentId, input);
    sendJson(res, 200, { success: true, ...result });
  } catch (error) {
    attachmentError(res, error);
  }
}
