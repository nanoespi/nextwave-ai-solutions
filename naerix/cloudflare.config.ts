import { bindings, defineConfig } from 'cf/config';

export default defineConfig({
  worker: {
    name: 'nextwave-ai-solutions',
    entrypoint: '@astrojs/cloudflare/entrypoints/server',
    compatibilityDate: '2026-12-17',
    assets: {
      notFoundHandling: '404-page',
    },
    env: {
      ASSETS: bindings.assets(),
      // RESEND_API_KEY is set in the dashboard. Declaring it here would block any deploy made
      // before it exists, and the dashboard only accepts secrets once a script is deployed.
    },
    observability: { enabled: true },
  },
});
