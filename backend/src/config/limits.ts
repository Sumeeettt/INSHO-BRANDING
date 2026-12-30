export const MAX_ATTACHMENTS = 5;

export const MAX_ATTACHMENT_BYTES =
  10 * 1024 * 1024;

export const MAX_TOTAL_ATTACHMENT_BYTES =
  MAX_ATTACHMENTS * MAX_ATTACHMENT_BYTES;

export const MAX_JSON_BYTES =
  1024 * 1024;

export const ALLOWED_EXTENSIONS = [
  "jpg",
  "jpeg",
  "png",
  "webp",
  "pdf"
] as const;

export const ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf"
] as const;

export const ENQUIRY_TYPES = [
  "event-design",
  "ai-design-studio",
  "premium-print",
  "design-intelligence",
  "corporate-mice",
  "white-label",
  "partnerships"
] as const;

export const EDIT_TOKEN_EXPIRY_DAYS = 30;