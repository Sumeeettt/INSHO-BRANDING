export type FormValue =
  | string
  | number
  | boolean
  | null
  | FormValue[]
  | { [key: string]: FormValue };

export interface EventDetails {
  [key: string]: FormValue;
}

export interface ContactEnquiry {
  name: string;
  email: string;
  message: string;

  company?: string;
  phone?: string;

  enquiryTypes?: string[];
  eventDetails?: EventDetails;

  additionalFields?: Record<string, FormValue>;
}

export interface StoredAttachment {
  id: string;
  enquiryId: string;
  originalName: string;
  storedName: string;
  mimeType: string;
  size: number;
  storagePath: string;
}

export type DownloadableAttachment = StoredAttachment;

export interface ModifiedAttachments extends UpdatedEnquiry {
  attachments: AttachmentSummary[];
}

export interface EnquiryRecord {
  id: string;
  client_email: string;
  form_data: string;
  edit_token_hash: string;
  token_expires_at: number;
  revision: number;
  created_at: string;
  updated_at: string;
}

export interface EnquiryResponse {
  success: boolean;
  enquiryId?: string;
  message: string;
}

export interface AttachmentSummary {
  id: string;
  originalName: string;
  mimeType: string;
  size: number;
}

export interface EditableEnquiry {
  enquiryId: string;
  enquiry: ContactEnquiry;
  attachments: AttachmentSummary[];
  revision: number;
  createdAt: string;
  updatedAt: string;
  tokenExpiresAt: number;
}

export interface UpdateEnquiryInput {
  enquiry: ContactEnquiry;
  revision: number;
}

export interface UpdatedEnquiry {
  enquiryId: string;
  revision: number;
  updatedAt: string;
}
