export const ASSESSMENT_TO = 'jeremy@tcjonesboro.com';
export const ASSESSMENT_FROM = 'Naerix Website <noreply@nextwaveaisolutions.com>';
export const TURNSTILE_ACTION = 'assessment';

export interface AssessmentFields {
  name: string;
  businessName: string;
  email: string;
  phone: string;
  businessType: string;
  timeSink: string;
  honeypot: string;
}

export interface AssessmentEnv {
  RESEND_API_KEY?: string;
  TURNSTILE_SECRET?: string;
  TURNSTILE_HOSTNAMES: string;
  ASSESSMENT_LIMITER: { limit(options: { key: string }): Promise<{ success: boolean }> };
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

async function passedTurnstile(
  token: unknown,
  ip: string | null,
  env: AssessmentEnv,
  fetcher: typeof fetch,
): Promise<boolean> {
  if (typeof token !== 'string' || !token || token.length > 2048) return false;
  const hostnames = env.TURNSTILE_HOSTNAMES.split(',').map((hostname) => hostname.trim());
  const body = new URLSearchParams({ secret: env.TURNSTILE_SECRET ?? '', response: token });
  if (ip) body.set('remoteip', ip);
  try {
    const response = await fetcher('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body,
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new Error(`siteverify ${response.status}`);
    const result = (await response.json()) as {
      success?: boolean;
      action?: string;
      hostname?: string;
      'error-codes'?: string[];
    };
    const passed =
      result.success === true &&
      result.action === TURNSTILE_ACTION &&
      hostnames.includes(result.hostname ?? '');
    if (!passed) {
      console.warn('Turnstile rejected', result['error-codes'], result.action, result.hostname);
    }
    return passed;
  } catch (error) {
    // Fail closed: an unverified request must not send email.
    console.error('Turnstile error', error);
    return false;
  }
}

export async function handleAssessment(
  request: Request,
  env: AssessmentEnv,
  fetcher: typeof fetch = fetch,
): Promise<Response> {
  // The form script asks for JSON. A plain form post comes from a browser that could not run
  // the security check, so it gets a page instead.
  const wantsJson = request.headers.get('Accept')?.includes('application/json') ?? false;
  const reply = (status: number, error?: string, headers: Record<string, string> = {}) =>
    wantsJson
      ? Response.json(error ? { ok: false, error } : { ok: true }, { status, headers })
      : new Response(null, { status: 303, headers: { Location: '/contact/not-sent/' } });

  const ip = request.headers.get('CF-Connecting-IP');
  const { success } = await env.ASSESSMENT_LIMITER.limit({ key: ip ?? 'unknown' });
  if (!success) {
    return reply(429, 'Too many requests. Please wait a minute and try again.', {
      'Retry-After': '60',
    });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return reply(400, 'Please send the form again.');
  }
  const fields = readAssessment(form);
  const problem = validateAssessment(fields);
  if (problem === 'spam') return reply(200);
  if (problem) return reply(400, problem);

  if (!env.RESEND_API_KEY || !env.TURNSTILE_SECRET) {
    console.error('RESEND_API_KEY or TURNSTILE_SECRET is not set');
    return reply(503, 'The form is not configured');
  }
  if (!(await passedTurnstile(form.get('cf-turnstile-response'), ip, env, fetcher))) {
    return reply(403, 'The security check did not pass. Please try again.');
  }

  const message = assessmentEmail(fields);
  try {
    const sent = await fetcher('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: ASSESSMENT_FROM,
        to: [ASSESSMENT_TO],
        reply_to: fields.email,
        ...message,
      }),
    });
    if (!sent.ok) throw new Error(`Resend ${sent.status}: ${await sent.text()}`);
  } catch (error) {
    console.error('Email error', error);
    return reply(502, 'Email delivery failed');
  }
  return reply(200);
}
