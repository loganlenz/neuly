/** Where the public site lives when SITE_URL is not configured */
const DEFAULT_PRODUCTION_URL = 'https://neuly.com';

/**
 * Public origin of the site, without a trailing slash. Every absolute link
 * Neuly emits (canonicals, sitemap, emails, Stripe redirects) goes through
 * here. Production falls back to the real domain: a missing SITE_URL must
 * never put http://localhost links in a sitemap or a password-reset email.
 */
export function siteUrl(): string {
  const configured = process.env.SITE_URL?.trim();
  const url = configured
    || (process.env.NODE_ENV === 'production' || process.env.RENDER
      ? DEFAULT_PRODUCTION_URL
      : `http://localhost:${process.env.PORT || 3001}`);
  return url.replace(/\/+$/, '');
}
