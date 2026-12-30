// The site key is public. Its secret is the TURNSTILE_SECRET Worker secret; never commit that.
// PUBLIC_TURNSTILE_SITEKEY overrides the key for local testing.
const productionSitekey = '';

export const turnstileSitekey: string =
  import.meta.env.PUBLIC_TURNSTILE_SITEKEY || productionSitekey;
