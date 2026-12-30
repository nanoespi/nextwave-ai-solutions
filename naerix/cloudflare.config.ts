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
      // RESEND_API_KEY and TURNSTILE_SECRET are set in the dashboard. Declaring them here would
      // block any deploy made before they exist, and the dashboard only accepts secrets once a
      // script is deployed.
      // Hostnames whose security checks the form accepts. Never add localhost here.
      TURNSTILE_HOSTNAMES: bindings.text('naerix.com,www.naerix.com'),
      // Five form submissions a minute per visitor IP address.
      ASSESSMENT_LIMITER: bindings.rateLimit({
        namespace: '1001',
        simple: { limit: 5, period: 60 },
      }),
    },
    observability: { enabled: true },
  },
});
