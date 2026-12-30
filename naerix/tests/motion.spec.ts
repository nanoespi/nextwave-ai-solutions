import { test, expect, type Page } from '@playwright/test';

const lineScale = (page: Page) =>
  page
    .locator('.steps li')
    .first()
    .evaluate((step) => new DOMMatrix(getComputedStyle(step, '::after').transform).d);

test('page changes use a transition that never blocks a click', async ({ page }) => {
  // Slow the wipe down so the click below lands in the middle of it.
  await page.addInitScript(() => {
    window.addEventListener('pagereveal', (event) => {
      const transition = (event as Event & { viewTransition?: { ready: Promise<void> } })
        .viewTransition;
      if (!transition) return;
      sessionStorage.setItem('transitions', String(Number(sessionStorage.transitions ?? 0) + 1));
      void transition.ready.then(() => {
        document.getAnimations().forEach((animation) => (animation.playbackRate = 0.05));
        document.documentElement.dataset.wiping = '';
      });
    });
  });
  await page.goto('/');
  await page
    .getByRole('navigation', { name: 'Main navigation' })
    .getByRole('link', { name: 'About', exact: true })
    .click();
  await expect(page).toHaveURL(/\/about\/$/);
  await expect(page.locator('html[data-wiping]')).toBeAttached();
  const link = page.locator('main').getByRole('link', { name: 'Explore our services' });
  await link.evaluate((element) =>
    element.scrollIntoView({ behavior: 'instant', block: 'center' }),
  );
  const box = (await link.boundingBox())!;
  await page.mouse.click(box.x + 40, box.y + box.height / 2);
  await expect(page).toHaveURL(/\/services\/$/, { timeout: 3000 });
  expect(await page.evaluate(() => Number(sessionStorage.transitions))).toBeGreaterThan(0);
});

test('the How it works line draws once the steps are reached', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.steps')).toHaveAttribute('data-pending', '');
  expect(await lineScale(page)).toBe(0);
  await page.locator('.steps').scrollIntoViewIfNeeded();
  await expect.poll(() => lineScale(page)).toBe(1);
});

test('a section reached by link is marked, and only that section', async ({ page }) => {
  await page.goto('/services/');
  const jumpLinks = page.getByRole('navigation', { name: 'Service sections' });
  await jumpLinks.getByRole('link', { name: 'Reporting' }).click();
  await expect(page.locator('#reporting')).toHaveAttribute('data-arrived', '');
  await page.goto('/#why-naerix');
  await expect(page.locator('[data-arrived]')).toHaveAttribute('id', 'why-naerix');
  await expect(page.locator('#why-naerix')).toBeFocused();
  await expect(page.locator('#why-naerix')).toHaveCSS('outline-style', 'none');
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    for (const id of ['documents', 'training']) {
      await page.goto(`/services/#${id}`);
      await expect(page.locator(`#${id}`)).toHaveAttribute('data-arrived', '');
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
      ).toBeLessThanOrEqual(0);
    }
  }
});

test('the copy button copies the address and confirms it', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/contact/');
  await page.getByRole('button', { name: 'Copy email address' }).click();
  await expect(page.getByRole('button', { name: 'Copied email address' })).toBeVisible();
  await expect(page.locator('[data-copy-status]')).toHaveText('Email address copied.');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    'admin@nextwaveaisolutions.com',
  );
  await expect(page.getByRole('button', { name: 'Copy email address' })).toBeVisible();
});

test('the copy button selects the address when the clipboard is refused', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.clipboard.writeText = () => Promise.reject(new Error('refused'));
  });
  await page.goto('/contact/');
  await page.getByRole('button', { name: 'Copy email address' }).click();
  await expect(page.locator('[data-copy-status]')).toContainText('Could not copy');
  expect(await page.evaluate(() => getSelection()?.toString().trim())).toBe(
    'admin@nextwaveaisolutions.com',
  );
});

test('reduced motion shows every finished state immediately', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    window.addEventListener('pagereveal', (event) => {
      if ((event as Event & { viewTransition?: unknown }).viewTransition)
        sessionStorage.setItem('transitioned', 'yes');
    });
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  expect(await lineScale(page)).toBe(1);
  await page.locator('.mobile-menu summary').click();
  const menu = page.getByRole('navigation', { name: 'Mobile navigation' });
  expect(await menu.evaluate((nav) => nav.getAnimations().length)).toBe(0);
  await menu.getByRole('link', { name: 'Contact' }).click();
  await expect(page).toHaveURL(/\/contact\/$/);
  expect(await page.evaluate(() => sessionStorage.getItem('transitioned'))).toBeNull();
  await page.getByRole('button', { name: 'Copy email address' }).click();
  await expect(page.getByRole('button', { name: 'Copied email address' })).toBeVisible();
});
