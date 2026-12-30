# Naerix portfolio website, version 2

An independent Astro application for the Naerix parent brand, created with Mason's web design skill. [Design direction, seed, and content decisions](DESIGN_DIRECTION.md).

The original site remains in the repository root; only its `tsconfig.json` differs from `main`, with the same settings written out in full. This folder is the complete version 2 application on the `v2` branch. The repository's `main` branch retains the original site at `ab3dd0ab3e8c7e5207afe8a162899b90c7cfe156`; the `v1.0.0` tag preserves that source revision. Version 2 was released as `v2.0.1` and is live at **https://naerix.com**. The initial launch revision is also retained as `v2.0.0`.

## Run locally

From this `naerix/` folder, using Node 24.19 (the tested version):

```powershell
npm.cmd ci
npm.cmd run dev
```

Open **http://127.0.0.1:4322**. The original root app retains its original commands. To use the new app from the repository root, run `npm.cmd --prefix naerix run dev`.

## Routes

| Route | Content |
| --- | --- |
| `/` | AI services homepage for Jonesboro and Northeast Arkansas businesses |
| `/services/` | Service details, how it works, and common questions |
| `/about/` | Company story, values, and founders |
| `/contact/` | Free AI assessment form, plus the alternate address `admin@nextwaveaisolutions.com` |
| `/contact/not-sent/` | Where a form post without JavaScript lands, with the email address |
| `/api/assessment` | Worker endpoint that emails assessment requests |
| `/talkabo/` | Talkabo product page, styled after and linking to talkabo.app (`/catherine-ai/` redirects here) |
| `/brickwise/` | Copper page for the operating facilities-management business |
| Unknown paths | Branded 404 recovery page |

Jonesboro Sage links to its public domain in a new tab. Its design reference is the approved public-data library preview; its deployment is independent of this app.

## Structure

```text
src/
  components/
    layout/     BaseLayout, Header, Footer
    sections/   Hero, Problem, WhatWeDo, HowItWorks, AiFitsAnywhere, WhyNaerix, BuiltByNaerix, FinalCta, Values, ComingSoon, Businesses, Approach
    ui/         Arrow, Logo, BusinessArt, TalkaboBubbles
    motion/     Sculpture
  data/         businesses.json, founders.json, nav.json
  lib/          Shared sculpture projection and geometry
  pages/        index, services, about, contact, talkabo, brickwise, 404
  styles/       tokens.css, global.css
public/
  fonts/        Existing licensed fonts and compressed WOFF2 copies
  images/       Unmodified source logo assets
tests/          Playwright flow, accessibility, navigation, and motion checks
```

Astro static output, TypeScript, Tailwind CSS v4, scoped CSS, and JSON content follow the original project conventions. Native semantic HTML handles the simple UI. Assessment requests post to a Cloudflare Worker route, which emails them through Resend. The Worker reads `RESEND_API_KEY` from a secret. Never commit that key.

The hero sculpture visibly rotates and includes Pause/Resume controls. Reduced-motion preferences keep it static initially, with a Play control available for an explicit choice. Rendering stops when paused, offscreen, or in a hidden tab. Without JavaScript, the server-rendered artwork remains visible and static.

## Verification

```powershell
npm.cmd run check
npm.cmd run build
npm.cmd test
```

Tests serve the built site on loopback port **4323**, separately from the development preview. They run in your installed Google Chrome, because the Chromium bundled with Playwright 1.61 stalls after page transitions under automation. `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` optionally selects a different Chromium-based browser.

The suite checks all five pages at **1440, 768, 390, and 320px**, including axe WCAG A/AA rules, horizontal overflow, console errors, internal routes and anchors, coming-soon scope, explicit placeholders, 404 recovery, keyboard navigation, pause/resume, reduced motion, and operation without JavaScript. Automated accessibility checks do not replace a screen-reader or real-device review.

Verified September 10, 2026: `astro check` reported zero errors, warnings, or hints; the static build generated six pages; **all 17 Playwright tests passed** in Chromium, with zero axe violations at the four tested widths. The original app's tracked files remain unchanged.

## Deployment and rollback

Cloudflare Worker: `nextwave-ai-solutions`, a static-assets Worker configured by [cloudflare.config.ts](cloudflare.config.ts). **Every push to `v2` builds and deploys the live site** at **https://naerix.com** through Workers Builds. Build settings, in the Cloudflare dashboard:

| Setting | Value |
| --- | --- |
| Production branch | `v2` |
| Root directory | `naerix` |
| Build command | `npm run build` |
| Deploy command | `npx cf deploy` |

Before pushing, run the checks above, plus a deploy preview that sends nothing to Cloudflare:

```powershell
npm.cmd run build
npx.cmd cf deploy --dry-run
```

Do not add a `wrangler.jsonc`; this project uses `cloudflare.config.ts` with the `cf` CLI. The site now has a Worker entrypoint, so deploy with `cf deploy`, not `cf deploy dist`. The bundler also reads the `tsconfig.json` in the repository root, so that file must not extend a package: root dependencies are not installed during the Cloudflare build. Never commit credentials.

The form is protected by a Turnstile check and a limit of five submissions a minute per IP address. The Turnstile widget must allow `naerix.com` and `www.naerix.com`. Its public site key lives in `src/data/turnstile.ts`, and its secret goes in the Worker secret `TURNSTILE_SECRET`. The hostnames the Worker accepts are in `cloudflare.config.ts`, so submissions from preview deployments are refused. For local work, set `PUBLIC_TURNSTILE_SITEKEY` to one of Cloudflare's test keys.

Set the Worker secret `RESEND_API_KEY` before the form can send mail. In the Cloudflare dashboard, open the `nextwave-ai-solutions` Worker, then Settings, then Variables and Secrets, and add `RESEND_API_KEY`. The Resend account must allow sending from `Naerix Website <noreply@nextwaveaisolutions.com>`. Assessment requests are sent to `jeremy@tcjonesboro.com`.

Canonicals, Open Graph URLs, and the sitemap use `naerix.com`. Redirects from `www`, HTTP, or `nextwaveaisolutions.com` belong in Cloudflare's domain settings, not in this app.

To roll back, open the Worker's Deployments in Cloudflare and roll back to an earlier version, then revert the commit on `v2` so that the next push does not redeploy it.

The earlier Cloudflare Pages project, also named `nextwave-ai-solutions`, used manual Direct Upload deployments. The version 1 site is preserved there at **https://df03b93c.nextwave-ai-solutions.pages.dev** (deployment `df03b93c-da68-4602-9d7c-90c76b0e8bbe`). Keep that deployment; do not delete it. It was uploaded from a dirty working tree, so it is the exact reference for the old live site; the `v1.0.0` tag preserves the committed source. To resume version 1 development, use `main` and the original root app.

## Later content

Keep `admin@nextwaveaisolutions.com` as the alternate contact unless a permanent address replaces it. Extend the Brickwise page when its content is ready. Build output is `naerix/dist/`.
