import { CrawledData, ChangeEvent } from '../models/types.js';
import { DataType, DataManifest } from './storage.js';
import { StorageBackend, ChangeEventQuery } from './storageBackend.js';

/**
 * Read-through cache in front of a storage backend, for the web server.
 *
 * Every list endpoint reads a whole table (thousands of JSONB rows) and
 * filters in memory, so without this each request pays a full table scan
 * plus JSON decoding. Tables only change when a crawl lands, so a short TTL
 * is safe: a page of requests shares one load, and concurrent requests for
 * a cold table share one query instead of stampeding the database.
 *
 * Callers get a fresh array each time (rows are shared and must be treated
 * as read-only), so an in-place sort in a handler cannot reorder the cache.
 */
export class CachingStorage implements StorageBackend {
  private cache = new Map<DataType, { at: number; rows: CrawledData[] }>();
  private pending = new Map<DataType, Promise<CrawledData[]>>();
  private stats: { at: number; value: DataManifest | null } | null = null;

  constructor(private inner: StorageBackend, private ttlMs = Number(process.env.STORAGE_CACHE_TTL_MS ?? 30_000)) {}

  get label(): string { return this.inner.label; }

  /** Drop cached tables (all of them when no type is given) */
  invalidate(type?: DataType): void {
    if (type) this.cache.delete(type); else this.cache.clear();
    this.stats = null;
  }

  async load<T extends CrawledData>(type: DataType): Promise<T[]> {
    const hit = this.cache.get(type);
    if (hit && Date.now() - hit.at < this.ttlMs) return [...hit.rows] as T[];
    let pending = this.pending.get(type);
    if (!pending) {
      pending = this.inner.load<CrawledData>(type)
        .then(rows => { this.cache.set(type, { at: Date.now(), rows }); return rows; })
        .finally(() => { this.pending.delete(type); });
      this.pending.set(type, pending);
    }
    return [...(await pending)] as T[];
  }

  async save<T extends CrawledData>(type: DataType, data: T[]): Promise<void> {
    await this.inner.save(type, data);
    this.invalidate(type);
  }

  async upsert<T extends CrawledData>(type: DataType, data: T[]): Promise<void> {
    await this.inner.upsert(type, data);
    this.invalidate(type);
  }

  async delete(type: DataType, ids: string[]): Promise<void> {
    await this.inner.delete(type, ids);
    this.invalidate(type);
  }

  async getStats(): Promise<DataManifest | null> {
    if (this.stats && Date.now() - this.stats.at < this.ttlMs) return this.stats.value;
    const value = await this.inner.getStats();
    this.stats = { at: Date.now(), value };
    return value;
  }

  recordFailure(type: DataType, error: string): Promise<void> { return this.inner.recordFailure(type, error); }
  saveChangeEvents(events: ChangeEvent[]): Promise<void> { return this.inner.saveChangeEvents(events); }
  loadChangeEvents(query?: ChangeEventQuery): Promise<ChangeEvent[]> { return this.inner.loadChangeEvents(query); }
  close(): Promise<void> { return this.inner.close(); }
}
