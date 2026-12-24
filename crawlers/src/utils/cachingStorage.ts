import { CrawledData, ChangeEvent } from '../models/types.js';
import { ALL_DATA_TYPES, DataType, DataManifest } from './storage.js';
import { StorageBackend, ChangeEventQuery } from './storageBackend.js';
import { logger } from './logger.js';

interface Entry {
  /** When the rows were last known to match the database */
  checkedAt: number;
  /** Table version (see StorageBackend.getVersions) read before the rows */
  version: string | undefined;
  rows: CrawledData[];
}

/** Rows older than this are never served while a refresh runs behind them */
const MAX_STALE_MS = 10 * 60_000;

/**
 * Read-through cache in front of a storage backend, for the web server.
 *
 * Every list endpoint reads a whole table (thousands of JSONB rows) and
 * filters in memory, so a cold read costs seconds. Visitors should never
 * wait for one:
 *   - an expired table is served as is and refreshed in the background
 *   - a refresh first compares the table's version (its latest crawl) and
 *     re-reads the rows only when a crawl has actually landed
 *   - keepWarm() loads every table at boot and re-checks it on a timer
 *
 * Callers get a fresh array each time (rows are shared and must be treated
 * as read-only), so an in-place sort in a handler cannot reorder the cache.
 */
export class CachingStorage implements StorageBackend {
  private cache = new Map<DataType, Entry>();
  private pending = new Map<DataType, Promise<CrawledData[]>>();
  /** Bumped by invalidate(): a read that started earlier may not be cached */
  private generation = new Map<DataType, number>();
  private stats: { at: number; value: DataManifest | null } | null = null;
  private warmTimer?: NodeJS.Timeout;

  constructor(
    private inner: StorageBackend,
    private ttlMs = Number(process.env.STORAGE_CACHE_TTL_MS ?? 60_000),
    /** Per-table predicate: rows it rejects are never served (or kept in memory) */
    private visible: Partial<Record<DataType, (row: CrawledData) => boolean>> = {}
  ) {}

  get label(): string { return this.inner.label; }

  /** Drop cached tables (all of them when no type is given) */
  invalidate(type?: DataType): void {
    for (const t of type ? [type] : ALL_DATA_TYPES) {
      this.cache.delete(t);
      this.pending.delete(t);
      this.generation.set(t, (this.generation.get(t) ?? 0) + 1);
    }
    this.stats = null;
  }

  async load<T extends CrawledData>(type: DataType): Promise<T[]> {
    const hit = this.cache.get(type);
    const age = hit ? Date.now() - hit.checkedAt : Infinity;
    if (hit && age < this.ttlMs) return [...hit.rows] as T[];
    if (hit && this.ttlMs > 0 && age < MAX_STALE_MS) {
      this.refresh([type]).catch(error => logger.warn(`[cache] refresh of ${type} failed: ${message(error)}`));
      return [...hit.rows] as T[];
    }
    return [...(await this.read(type))] as T[];
  }

  /**
   * Bring cached tables up to date, re-reading only those whose version
   * moved. Tables are read one after another: each briefly exists twice in
   * memory, and the web instance is small.
   */
  async refresh(types: readonly DataType[] = ALL_DATA_TYPES): Promise<void> {
    const versions = await this.inner.getVersions?.();
    for (const type of types) {
      const hit = this.cache.get(type);
      if (hit && versions && hit.version === versions[type]) hit.checkedAt = Date.now();
      else await this.read(type, versions);
    }
    this.stats = null;
  }

  /** Load every table now and keep them current, so no visitor waits */
  async keepWarm(intervalMs = this.ttlMs): Promise<void> {
    const run = () => this.refresh().catch(error => logger.warn(`[cache] warm-up failed: ${message(error)}`));
    await run();
    if (intervalMs <= 0 || this.warmTimer) return;
    let running = false;
    this.warmTimer = setInterval(() => {
      if (running) return;
      running = true;
      void run().finally(() => { running = false; });
    }, intervalMs);
    this.warmTimer.unref();
  }

  /** Read a table from the backend; concurrent readers share one query */
  private read(type: DataType, versions?: Partial<Record<DataType, string>>): Promise<CrawledData[]> {
    const inFlight = this.pending.get(type);
    if (inFlight) return inFlight;

    const generation = this.generation.get(type) ?? 0;
    const pending = (async () => {
      // The version is read first: if a crawl lands in between, the entry
      // looks out of date and is read again, never the other way round.
      const version = (versions ?? await this.inner.getVersions?.())?.[type];
      const all = await this.inner.load<CrawledData>(type);
      const visible = this.visible[type];
      const rows = visible ? all.filter(visible) : all;
      if ((this.generation.get(type) ?? 0) === generation) {
        this.cache.set(type, { checkedAt: Date.now(), version, rows });
      }
      return rows;
    })().finally(() => { if (this.pending.get(type) === pending) this.pending.delete(type); });
    this.pending.set(type, pending);
    return pending;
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
  close(): Promise<void> {
    if (this.warmTimer) clearInterval(this.warmTimer);
    this.warmTimer = undefined;
    return this.inner.close();
  }
}

function message(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
