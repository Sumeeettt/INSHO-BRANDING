import {
  randomBytes,
  createHash
} from "node:crypto";

export function generateEditToken(): string {
  return randomBytes(32).toString("hex");
}

export function hashToken(token: string): string {
  return createHash("sha256")
    .update(token)
    .digest("hex");
}

export function generateTokenExpiry(
  days: number = 30
): number {
  return Date.now() + days * 24 * 60 * 60 * 1000;
}