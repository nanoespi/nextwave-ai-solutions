import type { CloudflareConfig } from 'cf/config';

export default {
  worker: {
    name: 'nextwave-ai-solutions',
    compatibilityDate: '2026-12-17',
    // Serve the branded 404 page for unknown paths.
    assets: { notFoundHandling: '404-page' },
    observability: { enabled: true },
  },
} satisfies CloudflareConfig;
