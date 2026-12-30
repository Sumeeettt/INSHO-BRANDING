import type { IncomingMessage } from "node:http";

import { RequestBodyError } from "./bodyParser.js";

export function extractEditToken(
  req: IncomingMessage
): string {
  const authorization = req.headers.authorization;

  if (!authorization) {
    throw new RequestBodyError(
      "Edit authorization is required",
      401
    );
  }

  const match = /^Bearer ([a-f0-9]{64})$/i.exec(
    authorization
  );

  if (!match) {
    throw new RequestBodyError(
      "Invalid edit authorization",
      401
    );
  }

  return match[1].toLowerCase();
}
