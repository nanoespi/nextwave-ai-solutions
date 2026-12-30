import { test, expect } from './fixtures';
import AxeBuilder from '@axe-core/playwright';

const pages = [
  '/',
  '/services/',
  '/about/',
  '/contact/',
  '/contact/not-sent/',
  '/talkabo/',
  '/brickwise/',
];

for (const path of pages) {
  test(`${path} renders accessible content across desktop, tablet, and mobile`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    for (const width of [1440, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 900 });
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      await page.evaluate(() => document.fonts.ready);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(page.locator('main')).toHaveCount(1);
      const bounds = await page.evaluate(() => ({
        content: document.documentElement.scrollWidth,
        viewport: document.documentElement.clientWidth,
      }));
      expect(bounds.content, `${path} at ${width}px`).toBeLessThanOrEqual(bounds.viewport);
      const audit = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
        .analyze();
      expect(
        audit.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target) })),
      ).toEqual([]);
    }
    expect(errors).toEqual([]);
  });
}

test('email answering is part of the pitch', async ({ page }) => {
  await page.goto('/');
  await expect(
    page.getByText(
      'Naerix helps businesses in Jonesboro and Northeast Arkansas use AI to handle calls, emails, follow-ups, paperwork, and the other work that fills up your day.',
    ),
  ).toBeVisible();
  await expect(
    page.getByText(
      "Every business has calls to return, emails to answer, paperwork to file, and details to track.",
    ),
  ).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Unanswered emails.' })).toBeVisible();

  await page.goto('/services/#chat');
  const chat = page.locator('#chat');
  await expect(
    chat.getByText(
      'Sorting incoming email and drafting replies to common questions for your team to review and send',
    ),
  ).toBeVisible();
  await expect(chat.getByText('You stay in control.')).toBeVisible();
});

test('the personal assistant service and size tagline are on the site', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'AI personal assistant' })).toBeVisible();
  await expect(
    page.getByText('No business is too large or too small for Naerix to help.').first(),
  ).toBeVisible();
  await expect(
    page.locator('.final-cta').getByText('No business is too large or too small for Naerix to help.'),
  ).toBeVisible();

  await page.goto('/services/');
  await expect(
    page.getByRole('navigation', { name: 'Service sections' }).getByRole('link', {
      name: 'Personal assistant',
    }),
  ).toBeVisible();
  await page
    .getByRole('navigation', { name: 'Service sections' })
    .getByRole('link', { name: 'Personal assistant' })
    .click();
  await expect(page.locator('#personal-assistant')).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Keep your day, your inbox, and your to-do list under control.' }),
  ).toBeVisible();
  await expect(page.getByText('Is the personal assistant only for business owners?')).toBeVisible();
  await expect(
    page.locator('meta[name="description"]'),
  ).toHaveAttribute('content', /personal AI assistant/);
});

test('homepage presents the AI services offer and product pages still work', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('You know your business.');
  await page.getByRole('link', { name: 'See how we can help', exact: true }).first().click();
  await expect(page).toHaveURL(/\/services\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText(
    'AI consulting and automation',
  );

  await page.goto('/');
  await page.getByRole('link', { name: 'Learn about Talkabo', exact: true }).click();
  await expect(page).toHaveURL(/\/talkabo\/$/);
  await expect(page.locator('main').getByText('Available now', { exact: true })).toBeVisible();
  await expect(page.locator('form, input, textarea, iframe')).toHaveCount(0);
  await page.getByRole('link', { name: 'Meet the company behind it' }).click();
  await expect(page).toHaveURL(/\/about\/$/);
  await expect(
    page.getByRole('heading', { name: 'People. Expertise. Possibility.' }),
  ).toBeVisible();

  await page.goto('/');
  await page.getByRole('link', { name: 'Learn about NAERIX Brickwise', exact: true }).click();
  await expect(page).toHaveURL(/\/brickwise\/$/);
  await expect(page.locator('main').getByText('Now operating', { exact: true })).toBeVisible();
  await expect(page.getByText(/coming soon/i)).toHaveCount(0);
  await page.getByRole('link', { name: /Our businesses/ }).click();
  await expect(
    page.locator('#built-by-naerix').getByRole('heading', { name: 'NAERIX Brickwise' }),
  ).toBeVisible();
});

test('subsidiary links use the public domain and identify their new-tab behavior', async ({
  page,
}) => {
  await page.goto('/');
  const sage = page.getByRole('link', { name: 'Visit Jonesboro Sage (opens in a new tab)' });
  await expect(sage).toHaveAttribute('href', 'https://jonesborosage.com');
  await expect(sage).toHaveAttribute('target', '_blank');
  await expect(sage).toHaveAttribute('rel', 'noopener noreferrer');
});

test('the Talkabo page links to the live product in a new tab', async ({ page }) => {
  await page.goto('/talkabo/');
  await expect(page.getByRole('heading', { level: 1, name: 'Talkabo' })).toBeVisible();
  const visit = page.getByRole('link', { name: 'Visit Talkabo (opens in a new tab)' });
  await expect(visit).toHaveAttribute('href', 'https://talkabo.app/');
  await expect(visit).toHaveAttribute('target', '_blank');
  await expect(visit).toHaveAttribute('rel', 'noopener noreferrer');
});

test('the About page introduces Jeremy Terrell, Mason Clark, and Nano Espinoza', async ({
  page,
}) => {
  await page.goto('/about/#founders');
  const jeremy = page.locator('.founder').first();
  await expect(jeremy.getByRole('heading', { name: 'Jeremy Terrell' })).toBeVisible();
  await expect(
    jeremy.getByText('Founding Partner & Director of Product Expansion', { exact: true }),
  ).toBeVisible();
  const jeremyPortrait = jeremy.getByRole('img', { name: 'Portrait of Jeremy Terrell' });
  await jeremyPortrait.scrollIntoViewIfNeeded();
  await expect
    .poll(() => jeremyPortrait.evaluate((img) => (img as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0);

  const mason = page.locator('.founder').nth(1);
  await expect(mason.getByRole('heading', { name: 'Mason Clark' })).toBeVisible();
  await expect(
    mason.getByText('Founding Partner & Director of Analytics & Insights', { exact: true }),
  ).toBeVisible();
  await expect(
    mason.getByText(
      "Born into a family of entrepreneurs, Mason has had a lifelong passion for developing small businesses. He's worked in real estate, logistics, and construction, and is a Google certified Data Analyst and has spent 1000+ hours building data systems with AI for Northeast Arkansas. This combination of skills and experiences offers an unparalleled ability to understand an industry broadly and produce cutting edge solutions.",
      { exact: true },
    ),
  ).toBeVisible();
  const masonPortrait = mason.getByRole('img', { name: 'Portrait of Mason Clark' });
  await masonPortrait.scrollIntoViewIfNeeded();
  await expect
    .poll(() => masonPortrait.evaluate((img) => (img as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0);

  const nano = page.locator('.founder').last();
  await expect(nano.getByRole('heading', { name: 'Nano Espinoza' })).toBeVisible();
  await expect(
    nano.getByText('Founding Partner & Systems Architect', { exact: true }),
  ).toBeVisible();
  const portrait = nano.getByRole('img', { name: 'Portrait of Nano Espinoza' });
  await portrait.scrollIntoViewIfNeeded();
  await expect
    .poll(() => portrait.evaluate((img) => (img as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0);

  await expect(page.getByText('About Naerix', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('What we stand for', { exact: true })).toBeVisible();
  await expect(page.getByText('The founders', { exact: true })).toBeVisible();
});

test('sections, lists, and the mobile menu are not numbered', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of pages) {
    await page.goto(path);
    await page.locator('.mobile-menu summary').click();
    const numbered = await page
      .locator('body')
      .evaluate((body) => (body as HTMLElement).innerText.match(/^\s*0\d\b.*$|\/ 0\d\b/gm));
    expect(numbered, path).toBeNull();
  }
});

test('homepage trust section uses founder facts already on the site', async ({ page }) => {
  await page.goto('/');
  const trust = page.locator('#trust');
  await expect(trust.getByRole('heading', { name: 'Jeremy Terrell' })).toBeVisible();
  await expect(trust.getByText('Chicago Board of Trade')).toBeVisible();
  await expect(trust.getByText('Google certified Data Analyst')).toBeVisible();
  await expect(trust.getByText("Anthropic's Claude Certified Architect")).toBeVisible();
  await expect(trust.getByText('Talkabo and Jonesboro Sage')).toBeVisible();
  await expect(page.getByText('Get your free AI assessment').first()).toBeVisible();
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    'content',
    'https://naerix.com/images/og-naerix.png',
  );
  await expect
    .poll(() => page.locator('script[type="application/ld+json"]').textContent())
    .toContain('Nextwave AI Solutions, LLC');
});

test('the assessment form validates and shows success or error messages', async ({ page }) => {
  await page.goto('/contact/#assessment');
  await page.getByRole('button', { name: 'Get your free AI assessment' }).click();
  await expect(page.locator('[data-form-status]')).toContainText('required fields');
  await expect(page.locator('[name="cf-turnstile-response"]')).toBeAttached();

  await page.route('**/api/assessment', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ ok: true }),
    });
  });
  await page.getByLabel('Your name').fill('Alex Owner');
  await page.getByLabel('Business name').fill('Example Shop');
  await page.getByLabel('Email').fill('alex@example.com');
  await page.getByLabel('What kind of business?').fill('Retail');
  await page.getByLabel('What takes up too much of your time?').fill('Missed calls');
  await page.getByRole('button', { name: 'Get your free AI assessment' }).click();
  await expect(page.locator('[data-form-status]')).toContainText('free AI assessment');

  expect(await page.evaluate(() => (window as { turnstileResets?: number }).turnstileResets)).toBe(
    1,
  );

  await page.unroute('**/api/assessment');
  await page.route('**/api/assessment', async (route) => {
    await route.fulfill({
      status: 502,
      contentType: 'application/json',
      body: JSON.stringify({ ok: false }),
    });
  });
  await page.getByLabel('Your name').fill('Alex Owner');
  await page.getByLabel('Business name').fill('Example Shop');
  await page.getByLabel('Email').fill('alex@example.com');
  await page.getByLabel('What kind of business?').fill('Retail');
  await page.getByLabel('What takes up too much of your time?').fill('Missed calls');
  await page.getByRole('button', { name: 'Get your free AI assessment' }).click();
  await expect(page.locator('[data-form-status]')).toContainText("didn't go through");

  await page.unroute('**/api/assessment');
  await page.route('**/api/assessment', (route) =>
    route.fulfill({ status: 429, json: { ok: false, error: 'Too many requests.' } }),
  );
  await page.getByRole('button', { name: 'Get your free AI assessment' }).click();
  await expect(page.locator('[data-form-status]')).toHaveText('Too many requests.');
});

test('the assessment form explains a blocked security check', async ({ page }) => {
  await page.route('https://challenges.cloudflare.com/**', (route) => route.abort());
  await page.goto('/contact/');
  await page.getByLabel('Your name').fill('Alex Owner');
  await page.getByLabel('Business name').fill('Example Shop');
  await page.getByLabel('Email').fill('alex@example.com');
  await page.getByLabel('What kind of business?').fill('Retail');
  await page.getByLabel('What takes up too much of your time?').fill('Missed calls');
  await page.getByRole('button', { name: 'Get your free AI assessment' }).click();
  await expect(page.locator('[data-form-status]')).toContainText('security check');
});

test('contact offers a working email link and the footer names the legal entity', async ({
  page,
}) => {
  await page.goto('/about/#founders');
  await expect(page.getByText('Founder name', { exact: true })).toHaveCount(0);
  await expect(page.getByText('Biography coming soon.', { exact: true })).toHaveCount(0);
  await page.goto('/contact/');
  await expect(page.getByText('Email address coming soon')).toHaveCount(0);
  await expect(page.getByText('hello@naerix.com')).toHaveCount(0);
  await expect(page.getByText('investors@naerix.com')).toHaveCount(0);
  await expect(page.getByText(/enquir/i)).toHaveCount(0);
  await expect(
    page.getByRole('link', { name: 'admin@nextwaveaisolutions.com', exact: true }),
  ).toHaveAttribute('href', 'mailto:admin@nextwaveaisolutions.com');
  await expect(page.locator('form[data-assessment-form]')).toHaveCount(1);
  await expect(page.getByLabel('Your name')).toBeVisible();
  await expect(page.getByLabel('Business name')).toBeVisible();
  await expect(page.getByLabel('Email')).toBeVisible();
  await expect(page.getByLabel('Phone (optional)')).toBeVisible();
  await expect(page.getByLabel('What kind of business?')).toBeVisible();
  await expect(page.getByLabel('What takes up too much of your time?')).toBeVisible();
  await expect(page.locator('footer')).toContainText('Nextwave AI Solutions, LLC');
});

test('all internal links resolve and point to real fragment targets', async ({ page, request }) => {
  const links = new Set<string>();
  for (const path of pages) {
    await page.goto(path);
    const pageLinks = await page
      .locator('a[href]')
      .evaluateAll((anchors) =>
        anchors
          .map((a) => (a as HTMLAnchorElement).href)
          .filter((href) => href.startsWith(location.origin)),
      );
    pageLinks.forEach((href) => links.add(href));
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      `https://naerix.com${path}`,
    );
  }
  for (const href of links) {
    const url = new URL(href);
    const response = await request.get(url.pathname);
    expect(response.status(), href).toBe(200);
    if (url.hash) {
      await page.goto(href);
      await expect(page.locator(`[id="${url.hash.slice(1)}"]`), href).toHaveCount(1);
    }
  }
});

test('unknown pages show a usable recovery page', async ({ page }) => {
  const response = await page.goto('/this-page-does-not-exist/');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { name: 'A different direction.' })).toBeVisible();
  await page.getByRole('link', { name: 'Back to Naerix', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('You know your business.');
});

test('content and mobile navigation work without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 390, height: 844 },
  });
  const page = await context.newPage();
  await page.goto('http://127.0.0.1:4323/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.locator('.motion-button')).toBeHidden();
  await page.locator('summary').click();
  const mobileNav = page.getByRole('navigation', { name: 'Mobile navigation' });
  // Playwright cannot wait out a CSS animation itself when JavaScript is off.
  await expect(mobileNav).toHaveCSS('opacity', '1');
  await mobileNav.getByRole('link', { name: /About/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('People. Expertise.');
  await page.goto('http://127.0.0.1:4323/contact/');
  await expect(page.locator('.form-noscript')).toBeVisible();
  await expect(page.getByLabel('Your name')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Get your free AI assessment' })).toBeHidden();
  await context.close();
});
