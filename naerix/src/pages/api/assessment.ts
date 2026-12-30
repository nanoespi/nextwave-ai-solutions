import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import {
  ASSESSMENT_FROM,
  ASSESSMENT_TO,
  assessmentEmail,
  readAssessment,
  validateAssessment,
} from '../../worker/assessment';

export const prerender = false;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });

export const POST: APIRoute = async ({ request }) => {
  const form = await request.formData();
  const fields = readAssessment(form);
  const problem = validateAssessment(fields);
  if (problem === 'spam') return json({ ok: true });
  if (problem) return json({ ok: false, error: problem }, 400);

  const apiKey = (env as { RESEND_API_KEY?: string }).RESEND_API_KEY;
  if (!apiKey) return json({ ok: false, error: 'Email is not configured' }, 503);

  const message = assessmentEmail(fields);
  const sent = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: ASSESSMENT_FROM,
      to: [ASSESSMENT_TO],
      reply_to: fields.email,
      subject: message.subject,
      text: message.text,
      html: message.html,
    }),
  });

  if (!sent.ok) {
    console.error('Resend error', await sent.text());
    return json({ ok: false, error: 'Email delivery failed' }, 502);
  }
  return json({ ok: true });
};
