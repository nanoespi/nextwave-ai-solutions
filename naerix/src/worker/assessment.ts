export const ASSESSMENT_TO = 'jeremy@tcjonesboro.com';
export const ASSESSMENT_FROM = 'Naerix Website <noreply@nextwaveaisolutions.com>';

export interface AssessmentFields {
  name: string;
  businessName: string;
  email: string;
  phone: string;
  businessType: string;
  timeSink: string;
  honeypot: string;
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function readAssessment(form: FormData): AssessmentFields {
  const value = (key: string) => String(form.get(key) ?? '').trim();
  return {
    name: value('name'),
    businessName: value('businessName'),
    email: value('email'),
    phone: value('phone'),
    businessType: value('businessType'),
    timeSink: value('timeSink'),
    honeypot: value('company_website'),
  };
}

export function validateAssessment(fields: AssessmentFields): string | null {
  if (fields.honeypot) return 'spam';
  if (!fields.name || fields.name.length > 120) return 'Please enter your name.';
  if (!fields.businessName || fields.businessName.length > 160) {
    return 'Please enter your business name.';
  }
  if (!fields.email || fields.email.length > 160 || !emailPattern.test(fields.email)) {
    return 'Please enter a valid email address.';
  }
  if (fields.phone.length > 40) return 'Please enter a shorter phone number.';
  if (!fields.businessType || fields.businessType.length > 160) {
    return 'Please tell us what kind of business you have.';
  }
  if (!fields.timeSink || fields.timeSink.length > 4000) {
    return 'Please tell us what takes up too much of your time.';
  }
  return null;
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export function assessmentEmail(fields: AssessmentFields): {
  subject: string;
  text: string;
  html: string;
} {
  const phone = fields.phone || 'Not provided';
  const text = [
    'New free AI assessment request',
    '',
    `Name: ${fields.name}`,
    `Business: ${fields.businessName}`,
    `Email: ${fields.email}`,
    `Phone: ${phone}`,
    `Kind of business: ${fields.businessType}`,
    '',
    'What takes up too much of your time?',
    fields.timeSink,
  ].join('\n');
  const html = `
    <p><strong>Name:</strong> ${escapeHtml(fields.name)}</p>
    <p><strong>Business:</strong> ${escapeHtml(fields.businessName)}</p>
    <p><strong>Email:</strong> ${escapeHtml(fields.email)}</p>
    <p><strong>Phone:</strong> ${escapeHtml(phone)}</p>
    <p><strong>Kind of business:</strong> ${escapeHtml(fields.businessType)}</p>
    <p><strong>What takes up too much of your time?</strong></p>
    <p>${escapeHtml(fields.timeSink).replaceAll('\n', '<br>')}</p>
  `.trim();
  return {
    subject: `Free AI assessment request from ${fields.name} at ${fields.businessName}`,
    text,
    html,
  };
}
