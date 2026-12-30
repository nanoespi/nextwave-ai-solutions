import { test, expect } from '@playwright/test';
import { handleAssessment, type AssessmentEnv } from '../src/worker/assessment';

const valid = {
  name: 'Alex Owner',
  businessName: 'Example Shop',
  email: 'alex@example.com',
  businessType: 'Retail',
  timeSink: 'Missed calls',
  'cf-turnstile-response': 'token',
};
const passed = { success: true, action: 'assessment', hostname: 'naerix.com' };

function setup(verification: unknown = passed, { limited = false, resendStatus = 200 } = {}) {
  const calls: { url: string; body: string }[] = [];
  const keys: string[] = [];
  const env: AssessmentEnv = {
    RESEND_API_KEY: 'resend-key',
    TURNSTILE_SECRET: 'turnstile-secret',
    TURNSTILE_HOSTNAMES: 'naerix.com,www.naerix.com',
    ASSESSMENT_LIMITER: {
      limit: async ({ key }) => {
        keys.push(key);
        return { success: !limited };
      },
    },
  };
  const fetcher = (async (url: string, init: RequestInit) => {
    calls.push({ url, body: String(init.body) });
    if (url.includes('siteverify')) {
      if (verification instanceof Error) throw verification;
      return Response.json(verification);
    }
    return Response.json({}, { status: resendStatus });
  }) as unknown as typeof fetch;
  const send = (fields: Record<string, string> = valid, accept = 'application/json') =>
    handleAssessment(
      new Request('https://naerix.com/api/assessment', {
        method: 'POST',
        headers: { Accept: accept, 'CF-Connecting-IP': '203.0.113.7' },
        body: new URLSearchParams(fields),
      }),
      env,
      fetcher,
    );
  return { env, fetcher, calls, keys, send };
}

test('a verified request is emailed once', async () => {
  const { send, calls, keys } = setup();
  expect((await send()).status).toBe(200);
  expect(calls.map((call) => new URL(call.url).hostname)).toEqual([
    'challenges.cloudflare.com',
    'api.resend.com',
  ]);
  expect(calls[0].body).toContain('response=token');
  expect(keys).toEqual(['203.0.113.7']);
});

for (const [name, result] of Object.entries({
  'a rejected token': { success: false },
  'a token for another action': { ...passed, action: 'login' },
  'a token from another hostname': { ...passed, hostname: 'evil.example' },
  'a verification outage': new Error('offline'),
})) {
  test(`${name} never sends email`, async () => {
    const { send, calls } = setup(result);
    expect((await send()).status).toBe(403);
    expect(calls).toHaveLength(1);
  });
}

test('a missing token is refused without calling Cloudflare', async () => {
  const { send, calls } = setup();
  expect((await send({ ...valid, 'cf-turnstile-response': '' })).status).toBe(403);
  expect(calls).toHaveLength(0);
});

test('a rate limited visitor is refused before anything else runs', async () => {
  const { send, calls } = setup(passed, { limited: true });
  const response = await send();
  expect(response.status).toBe(429);
  expect(response.headers.get('Retry-After')).toBe('60');
  expect(calls).toHaveLength(0);
});

test('missing secrets, bad fields, spam, and email failures are handled', async () => {
  const missing = setup();
  missing.env.TURNSTILE_SECRET = undefined;
  expect((await missing.send()).status).toBe(503);
  expect(missing.calls).toHaveLength(0);

  const { send, calls } = setup();
  expect((await send({ ...valid, email: 'nope' })).status).toBe(400);
  expect((await send({ ...valid, company_website: 'x' })).status).toBe(200);
  expect(calls).toHaveLength(0);

  expect((await setup(passed, { resendStatus: 500 }).send()).status).toBe(502);
});

test('a body that is not a form is a bad request', async () => {
  const { env, fetcher } = setup();
  const request = new Request('https://naerix.com/api/assessment', {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: '{}',
  });
  expect((await handleAssessment(request, env, fetcher)).status).toBe(400);
});

test('a plain form post is sent to a page instead of raw JSON', async () => {
  const { send } = setup();
  const response = await send({ ...valid, 'cf-turnstile-response': '' }, 'text/html');
  expect(response.status).toBe(303);
  expect(response.headers.get('Location')).toBe('/contact/not-sent/');
});
