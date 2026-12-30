import { attachmentExtensions, maxAttachments, maxAttachmentBytes } from '../data/contact';
import { readEnquiry, submitEnquiry } from './contact-enquiry';

export function setupContactForm(form: HTMLFormElement) {
  const name = form.querySelector<HTMLInputElement>('#contact-name')!;
  const email = form.querySelector<HTMLInputElement>('#contact-email')!;
  const message = form.querySelector<HTMLTextAreaElement>('#contact-message')!;
  const categories = [...form.querySelectorAll<HTMLInputElement>('input[name="enquiryTypes"]')];
  const categoryError = form.querySelector<HTMLElement>('#enquiry-category-error');
  const picker = form.querySelector<HTMLInputElement>('#contact-files')!;
  const fileList = form.querySelector<HTMLUListElement>('.contact-file-list')!;
  const fileError = form.querySelector<HTMLElement>('#contact-file-error')!;
  const status = form.querySelector<HTMLElement>('.contact-status')!;
  const button = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const attachments: File[] = [];

  function preselectCategory() {
    const requested = new URLSearchParams(window.location.search).get('service');
    const match = categories.find(input => input.value === requested);
    if (match) match.checked = true;
    const division = form.querySelector<HTMLSelectElement>('#contact-division');
    if (division && [...division.options].some(option => option.value === requested)) division.value = requested!;
  }

  function renderAttachments() {
    fileList.replaceChildren(...attachments.map((file, index) => {
      const row = document.createElement('li');
      const filename = document.createElement('span');
      filename.textContent = file.name;
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.textContent = 'Remove';
      remove.setAttribute('aria-label', `Remove ${file.name}`);
      remove.addEventListener('click', () => {
        attachments.splice(index, 1);
        fileError.textContent = '';
        renderAttachments();
        status.textContent = `Removed ${file.name}.`;
        const next = fileList.querySelectorAll('button')[index];
        (next ?? fileList.querySelector('button') ?? picker).focus();
      });
      row.append(filename, remove);
      return row;
    }));
  }

  picker.addEventListener('change', () => {
    const rejected: string[] = [];
    let added = 0;
    for (const file of picker.files ?? []) {
      const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
      if (!attachmentExtensions.includes(extension) || file.size === 0 || file.size > maxAttachmentBytes) {
        rejected.push(`${file.name} must be a supported, non-empty file no larger than 10 MB.`);
      } else if (attachments.length >= maxAttachments) {
        rejected.push('You can attach up to five files.');
        break;
      } else {
        attachments.push(file);
        added++;
      }
    }
    picker.value = '';
    renderAttachments();
    fileError.textContent = rejected.join(' ');
    status.textContent = added ? `${added} attachment${added === 1 ? '' : 's'} selected.` : '';
  });

  function showError(field: HTMLInputElement | HTMLTextAreaElement, error: string) {
    const description = form.querySelector<HTMLElement>(`#${field.id}-error`)!;
    description.textContent = error;
    if (error) field.setAttribute('aria-invalid', 'true');
    else field.removeAttribute('aria-invalid');
  }

  for (const field of [name, email, message]) {
    field.addEventListener('input', () => showError(field, ''));
  }

  for (const option of categories) {
    option.addEventListener('change', () => {
      if (categoryError && categories.some(input => input.checked)) categoryError.textContent = '';
    });
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    status.textContent = '';
    if (!form.reportValidity()) return;
    const enquiry = readEnquiry(form);
    const categoryMessage = categories.length && !enquiry.enquiryTypes.length ? 'Select at least one enquiry category.' : '';
    if (categoryError) categoryError.textContent = categoryMessage;
    const errors = [
      [name, enquiry.name ? '' : 'Enter your name.'],
      [email, enquiry.email && !email.validity.typeMismatch ? '' : 'Enter a valid email address.'],
      [message, /[\p{L}\p{N}]/u.test(enquiry.message) ? '' : 'Add a short description of your project.'],
    ] as const;
    for (const [field, error] of errors) showError(field, error);
    const firstInvalid = categoryMessage ? categories[0] : errors.find(([, error]) => error)?.[0];
    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    button.disabled = true;
    form.setAttribute('aria-busy', 'true');
    try {
      const result = await submitEnquiry(enquiry, attachments);
      if (!result.available) status.textContent = 'Enquiry delivery is unavailable. Your details and files have not been sent.';
    } finally {
      form.removeAttribute('aria-busy');
      button.disabled = false;
    }
  });

  preselectCategory();
  button.disabled = false;
}
