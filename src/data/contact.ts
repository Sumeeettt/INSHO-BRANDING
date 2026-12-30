export const enquiryUrl = '/contact/#enquiry';

export const enquiryTypes = [
  { id: 'event-design', label: 'Event Design & Styling' },
  { id: 'ai-design-studio', label: 'AI Design Studio' },
  { id: 'premium-print', label: 'Premium Print Invitations' },
  { id: 'design-intelligence', label: 'Design Intelligence / Production Documentation' },
  { id: 'corporate-mice', label: 'Corporate / MICE Requirements' },
  { id: 'white-label', label: 'White-Label Services' },
  { id: 'partnerships', label: 'Partnerships / Industry Collaboration' },
] as const;

export const attachmentExtensions = ['jpg', 'jpeg', 'png', 'webp', 'pdf'];
export const maxAttachments = 5;
export const maxAttachmentBytes = 10 * 1024 * 1024;
