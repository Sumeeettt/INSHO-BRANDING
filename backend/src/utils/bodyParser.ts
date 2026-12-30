import type { IncomingMessage } from "node:http";

export class RequestBodyError extends Error {
  constructor(
    message: string,
    public statusCode: number
  ) {
    super(message);
  }
}

export async function parseBody(
  req: IncomingMessage
): Promise<unknown> {

  const chunks: Buffer[] = [];
  const maxSize = 1024 * 1024;
  let totalSize = 0;

  const contentType =
    req.headers["content-type"] || "";

  if (
    contentType.split(";")[0].trim().toLowerCase()
    !== "application/json"
  ) {
    throw new RequestBodyError(
      "Content-Type must be application/json",
      415
    );
  }

  for await (
    const chunk of req.iterator({
      destroyOnReturn: false
    })
  ) {
    const buffer = Buffer.isBuffer(chunk)
      ? chunk
      : Buffer.from(chunk);

    totalSize += buffer.length;

    if (totalSize > maxSize) {
      throw new RequestBodyError(
        "Request body is too large",
        413
      );
    }

    chunks.push(buffer);
  }

  try {
    const body = Buffer.concat(chunks)
      .toString("utf8");

    return JSON.parse(body);
  } catch {
    throw new RequestBodyError(
      "Invalid JSON request body",
      400
    );
  }
}