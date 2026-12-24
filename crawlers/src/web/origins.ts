import type { CorsOptions } from 'cors';
import { siteUrl } from '../utils/siteUrl.js';

/**
 * Browser origins that may use a visitor's session. Everyone else can still
 * call the API with an API key, but never with the visitor's cookie:
 * reflecting arbitrary origins with credentials would let any website read a
 * signed-in user's data.
 */
export function isFirstPartyOrigin(origin: string): boolean {
  const extra = (process.env.CORS_ORIGINS ?? '').split(',').map(s => s.trim().replace(/\/+$/, '')).filter(Boolean);
  const site = siteUrl();
  if (origin === site || extra.includes(origin)) return true;
  try {
    const { protocol, hostname } = new URL(origin);
    if (process.env.NODE_ENV !== 'production' && ['localhost', '127.0.0.1'].includes(hostname)) return true;
    return protocol === 'https:' && hostname === `www.${new URL(site).hostname}`;
  } catch {
    return false;
  }
}

export function corsOptionsFor(origin: string | undefined): CorsOptions {
  const firstParty = origin !== undefined && isFirstPartyOrigin(origin);
  return {
    origin: firstParty ? origin : '*',
    credentials: firstParty,
    exposedHeaders: ['X-RateLimit-Limit', 'X-RateLimit-Remaining', 'X-RateLimit-Reset', 'X-Neuly-Rows', 'Retry-After']
  };
}
