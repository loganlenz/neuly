import { isIP } from 'net';
import type { Request, Response, NextFunction } from 'express';

/**
 * In-process fixed-window rate limiter. Good for a single web instance (the
 * launch topology); swap the store for Redis when the web tier scales out.
 */
export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  /** unix seconds when the current window resets */
  resetAt: number;
}

interface Bucket {
  count: number;
  windowStart: number;
}

export class RateLimiter {
  private buckets = new Map<string, Bucket>();
  private lastSweep = Date.now();

  constructor(private readonly windowMs: number) {}

  hit(key: string, limit: number, now = Date.now()): RateLimitResult {
    this.sweep(now);
    const bucket = this.buckets.get(key);
    const windowStart = Math.floor(now / this.windowMs) * this.windowMs;

    if (!bucket || bucket.windowStart !== windowStart) {
      this.buckets.set(key, { count: 1, windowStart });
      return { allowed: limit >= 1, limit, remaining: Math.max(0, limit - 1), resetAt: Math.ceil((windowStart + this.windowMs) / 1000) };
    }

    bucket.count++;
    return {
      allowed: bucket.count <= limit,
      limit,
      remaining: Math.max(0, limit - bucket.count),
      resetAt: Math.ceil((windowStart + this.windowMs) / 1000)
    };
  }

  /** Drop stale buckets so memory stays bounded under churny anonymous traffic */
  private sweep(now: number): void {
    if (now - this.lastSweep < this.windowMs) return;
    this.lastSweep = now;
    for (const [key, bucket] of this.buckets) {
      if (now - bucket.windowStart > this.windowMs * 2) this.buckets.delete(key);
    }
  }

  get size(): number {
    return this.buckets.size;
  }
}

export function setRateLimitHeaders(res: Response, result: RateLimitResult): void {
  res.setHeader('X-RateLimit-Limit', String(result.limit));
  res.setHeader('X-RateLimit-Remaining', String(result.remaining));
  res.setHeader('X-RateLimit-Reset', String(result.resetAt));
}

/**
 * Address that connected to us, as reported by infrastructure a caller
 * cannot forge. Render sits behind Cloudflare, which always overwrites
 * cf-connecting-ip; anywhere else that header is caller-controlled and
 * ignored. For visitors of neuly.com this is a Netlify edge server.
 */
export function peerIp(req: Request): string {
  const cloudflare = process.env.RENDER ? req.headers['cf-connecting-ip'] : undefined;
  return (typeof cloudflare === 'string' && cloudflare) || req.ip || req.socket.remoteAddress || 'unknown';
}

/**
 * The visitor's address. neuly.com reaches this server through Netlify's
 * proxy, which names the visitor in x-nf-client-connection-ip; without it
 * every visitor behind one edge server would share a rate limit. A caller
 * hitting this server directly could invent that header, so limits keyed on
 * clientIp are paired with a higher ceiling on peerIp.
 */
export function clientIp(req: Request): string {
  const viaNetlify = req.headers['x-nf-client-connection-ip'];
  return typeof viaNetlify === 'string' && isIP(viaNetlify) ? viaNetlify : peerIp(req);
}

/** How many visitors' worth of traffic one peer address may carry */
export const PEER_CEILING_FACTOR = 25;

/**
 * Express middleware factory: limits requests per key within the window.
 * `keyFor` returns null to skip limiting for a request.
 */
export function rateLimit(options: {
  windowMs: number;
  limit: number;
  keyFor?: (req: Request) => string | null;
  message?: string;
}) {
  const limiter = new RateLimiter(options.windowMs);
  const keyFor = options.keyFor ?? clientIp;
  return (req: Request, res: Response, next: NextFunction) => {
    const key = keyFor(req);
    if (key === null) return next();
    const result = limiter.hit(key, options.limit);
    setRateLimitHeaders(res, result);
    if (!result.allowed) {
      res.setHeader('Retry-After', String(Math.max(1, result.resetAt - Math.floor(Date.now() / 1000))));
      res.status(429).json({ error: options.message ?? 'Too many requests — slow down and retry shortly' });
      return;
    }
    next();
  };
}
