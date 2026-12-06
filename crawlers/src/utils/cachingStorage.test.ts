import { describe, it, expect, vi } from 'vitest';
import { CachingStorage } from './cachingStorage.js';
import type { StorageBackend } from './storageBackend.js';

function backend(rows: Record<string, unknown[]>) {
  const load = vi.fn(async (type: string) => rows[type] ?? []);
  return { inner: { load } as unknown as StorageBackend, load };
}

describe('CachingStorage', () => {
  it('serves repeat reads from memory and returns copies', async () => {
    const { inner, load } = backend({ jobs: [{ id: 1 }] });
    const cache = new CachingStorage(inner, 60_000);
    const first = await cache.load('jobs');
    first.push({ ...first[0] });
    const second = await cache.load('jobs');
    expect(load).toHaveBeenCalledTimes(1);
    expect(second).toHaveLength(1);
  });

  it('re-reads after invalidation, per type or everything', async () => {
    const { inner, load } = backend({ jobs: [], news: [] });
    const cache = new CachingStorage(inner, 60_000);
    await cache.load('jobs'); await cache.load('news');
    cache.invalidate('jobs');
    await cache.load('jobs'); await cache.load('news');
    expect(load).toHaveBeenCalledTimes(3);
    cache.invalidate();
    await cache.load('news');
    expect(load).toHaveBeenCalledTimes(4);
  });

  it('does not cache when the TTL is zero', async () => {
    const { inner, load } = backend({ jobs: [] });
    const cache = new CachingStorage(inner, 0);
    await cache.load('jobs'); await cache.load('jobs');
    expect(load).toHaveBeenCalledTimes(2);
  });
});
