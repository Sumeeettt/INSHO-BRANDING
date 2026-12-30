import { enquiryTypes } from '../data/contact';

export interface ContactEnquiry {
  name: string;
  email: string;
  company?: string;
  phone?: string;
  enquiryTypes: string[];
  message: string;
  eventDetails: Record<string, string>;
}

export function readEnquiry(form: HTMLFormElement): ContactEnquiry {
  const data = new FormData(form);
  const value = (key: string) => String(data.get(key) ?? '').trim();
  const selected = data.getAll('enquiryTypes');
  return {
    name: value('name'),
    email: value('email'),
    company: value('company') || undefined,
    phone: value('phone') || undefined,
    enquiryTypes: enquiryTypes.filter(({ id }) => selected.includes(id)).map(({ id }) => id),
    message: value('message'),
    eventDetails: Object.fromEntries(['eventName', 'eventTheme', 'setting', 'eventDate', 'eventType', 'eventTime', 'eventCategory', 'eventFormat', 'deliveryApproach'].map(key => [key, value(key)])),
  };
}

// Delivery integration point. The preview intentionally makes no network request.
export async function submitEnquiry(
  _enquiry: ContactEnquiry,
  _attachments: readonly File[],
): Promise<{ available: false }> {
  return { available: false };
}
