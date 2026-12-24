import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import type { Request } from 'express';
import { APP_PAGES, appPageFor, renderShell } from './appPages.js';
import { WEB_SRC } from './frontend.js';
import { corsOptionsFor } from './origins.js';
import { clientIp, peerIp } from './rateLimit.js';
import { layout, notFound, scriptJson } from './seoPages.js';
import { siteUrl } from '../utils/siteUrl.js';

const shell = readFileSync(join(WEB_SRC, 'index.html'), 'utf-8');
const ctx = { authed: false } as unknown as Parameters<typeof layout>[2];

afterEach(() => vi.unstubAllEnvs());

describe('app pages', () => {
  it('knows the app routes and nothing else', () => {
    expect(appPageFor('/pricing')?.title).toContain('Pricing');
    expect(appPageFor('/pricing/')?.title).toContain('Pricing');
    expect(appPageFor('/datasets/shared/abc')?.noindex).toBe(true);
    expect(appPageFor('/wp-login.php')).toBeUndefined();
    expect(appPageFor('/constructor')).toBeUndefined();
  });

  it('covers every page the browser can navigate to', () => {
    const source = readFileSync(join(WEB_SRC, 'src', '40-live.jsx'), 'utf-8');
    const block = source.slice(source.indexOf('const PAGE_PATHS'), source.indexOf('// Pages a signed-out visitor'));
    const paths = [...block.matchAll(/: '(\/[^']*)'/g)].map(m => m[1]);
    expect(paths.length).toBeGreaterThan(15);
    expect(paths.filter(p => !APP_PAGES[p])).toEqual([]);
  });

  it('ships the home page metadata in the static shell, which Netlify serves directly', () => {
    vi.stubEnv('SITE_URL', 'https://neuly.com');
    const block = /<!--page-meta-->\s*([\s\S]*?)\s*<!--\/page-meta-->/;
    expect(renderShell(shell, '/', APP_PAGES['/'])).toBe(shell.replace(block, (_all, tags) => tags));
  });

  it('fills in one title, canonical and description per route', () => {
    vi.stubEnv('SITE_URL', 'https://neuly.com');
    const html = renderShell(shell, '/pricing', APP_PAGES['/pricing']);
    expect(html.match(/<title>/g)).toHaveLength(1);
    expect(html).toContain('<title>Plans &amp; Pricing — Neuly</title>');
    expect(html).toContain('<link rel="canonical" href="https://neuly.com/pricing">');
    expect(renderShell(shell, '/account', APP_PAGES['/account'])).toContain('content="noindex"');
  });
});

describe('server-rendered layout', () => {
  it('does not let a crawled title close an inline script', () => {
    const title = '</script><script>alert(1)</script>';
    expect(scriptJson({ title })).not.toContain('<');
    expect(JSON.parse(scriptJson({ title }))).toEqual({ title });
    const html = layout({ title, description: 'd', path: '/news/x', jsonLd: { headline: title } }, '', ctx);
    expect(html).not.toContain('<script>alert(1)');
  });

  it('answers unknown pages with a 404 that is not indexed', () => {
    const res = { status: vi.fn().mockReturnThis(), send: vi.fn() };
    notFound(res as never, 'Page', ctx);
    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.send.mock.calls[0][0]).toContain('noindex');
  });
});

describe('site URL and origins', () => {
  it('defaults to neuly.com in production', () => {
    vi.stubEnv('SITE_URL', '');
    vi.stubEnv('NODE_ENV', 'production');
    expect(siteUrl()).toBe('https://neuly.com');
  });

  it('allows cookies for our own origins only', () => {
    vi.stubEnv('SITE_URL', 'https://neuly.com');
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('CORS_ORIGINS', 'https://partner.example/');
    for (const ok of ['https://neuly.com', 'https://www.neuly.com', 'https://partner.example']) {
      expect(corsOptionsFor(ok)).toMatchObject({ origin: ok, credentials: true });
    }
    for (const no of ['https://evil.example', 'https://neuly.com.evil.example', 'http://www.neuly.com', 'http://localhost:3000', 'null', undefined]) {
      expect(corsOptionsFor(no)).toMatchObject({ origin: '*', credentials: false });
    }
  });
});

describe('client address', () => {
  const req = (headers: Record<string, string>) =>
    ({ ip: '10.0.0.1', headers, header: (n: string) => headers[n.toLowerCase()], get: (n: string) => headers[n.toLowerCase()] }) as unknown as Request;

  it('ignores the Cloudflare header unless it is really in front', () => {
    vi.stubEnv('RENDER', '');
    expect(peerIp(req({ 'cf-connecting-ip': '203.0.113.9' }))).toBe('10.0.0.1');
    vi.stubEnv('RENDER', 'true');
    expect(peerIp(req({ 'cf-connecting-ip': '203.0.113.9' }))).toBe('203.0.113.9');
  });

  it('uses the visitor address Netlify forwards, when it is one', () => {
    expect(clientIp(req({ 'x-nf-client-connection-ip': '198.51.100.7' }))).toBe('198.51.100.7');
    expect(clientIp(req({ 'x-nf-client-connection-ip': 'junk' }))).toBe('10.0.0.1');
  });
});
