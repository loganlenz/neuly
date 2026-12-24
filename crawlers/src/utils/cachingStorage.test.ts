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

  it('serves an expired table immediately and refreshes it behind the scenes', async () => {
    vi.useFakeTimers();
    try {
      const rows: Record<string, unknown[]> = { jobs: [{ id: 1 }] };
      const { inner, load } = backend(rows);
      const cache = new CachingStorage(inner, 1000);
      await cache.load('jobs');
      rows.jobs = [{ id: 1 }, { id: 2 }];
      vi.advanceTimersByTime(1500);
      expect(await cache.load('jobs')).toHaveLength(1);
      await vi.advanceTimersByTimeAsync(0);
      expect(await cache.load('jobs')).toHaveLength(2);
      expect(load).toHaveBeenCalledTimes(2);
      // Far too old to show: wait for the database instead
      rows.jobs = [];
      vi.advanceTimersByTime(60 * 60_000);
      expect(await cache.load('jobs')).toHaveLength(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it('re-reads only tables whose version moved', async () => {
    const { inner, load } = backend({ jobs: [{ id: 1 }], news: [{ id: 1 }] });
    const versions: Record<string, string> = { jobs: '1', news: '1' };
    inner.getVersions = async () => ({ ...versions });
    const cache = new CachingStorage(inner, 60_000);
    await cache.refresh(['jobs', 'news']);
    versions.news = '2';
    await cache.refresh(['jobs', 'news']);
    expect(load.mock.calls.map(c => c[0])).toEqual(['jobs', 'news', 'news']);
  });

  it('does not cache a read that was overtaken by an invalidation', async () => {
    let release: (rows: unknown[]) => void = () => undefined;
    const load = vi.fn()
      .mockImplementationOnce(() => new Promise(resolve => { release = resolve; }))
      .mockResolvedValue([{ id: 'new' }]);
    const cache = new CachingStorage({ load } as unknown as StorageBackend, 60_000);
    const early = cache.load('jobs');
    await Promise.resolve();
    cache.invalidate('jobs');
    release([{ id: 'old' }]);
    expect(await early).toEqual([{ id: 'old' }]);
    expect(await cache.load('jobs')).toEqual([{ id: 'new' }]);
  });
});
