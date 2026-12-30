import { test as base } from '@playwright/test';

// Stands in for Cloudflare's script so the suite never depends on a live challenge.
const turnstileStub = `
  window.turnstile = {
    render(container) {
      const input = document.createElement('input');
      input.type = 'hidden';
      input.name = 'cf-turnstile-response';
      input.value = 'test-token';
      container.append(input);
      return 'stub';
    },
    reset() { window.turnstileResets = (window.turnstileResets ?? 0) + 1; },
  };
`;

export const test = base.extend({
  page: async ({ page }, use) => {
    await page.route('https://challenges.cloudflare.com/**', (route) =>
      route.fulfill({ contentType: 'text/javascript', body: turnstileStub }),
    );
    await use(page);
  },
});
export { expect, type Page } from '@playwright/test';
