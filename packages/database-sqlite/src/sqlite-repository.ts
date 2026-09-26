import { DatabaseSync } from 'node:sqlite';
import { InMemoryWorldRepository, type MemoryRepositorySnapshot } from '@world-codex/application';

const READ_METHOD = /^(get|list|search|export)/;
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;

function replacer(this: unknown, key: string, value: unknown): unknown {
  const raw = this && typeof this === 'object' && key in (this as Record<string, unknown>)
    ? (this as Record<string, unknown>)[key]
    : value;
  if (typeof raw === 'bigint') return { $bigint: raw.toString() };
  if (raw instanceof Date) return { $date: raw.toISOString() };
  return value;
}

function reviver(key: string, value: unknown): unknown {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const record = value as Record<string, unknown>;
    if (typeof record.$bigint === 'string') return BigInt(record.$bigint);
    if (typeof record.$date === 'string') return new Date(record.$date);
  }
  if (
    typeof value === 'string' &&
    (key.endsWith('At') || key === 'recordedAt' || key === 'now') &&
    ISO_DATE_PATTERN.test(value)
  ) {
    const d = new Date(value);
    if (!Number.isNaN(d.getTime())) return d;
  }
  return value;
}

export interface SqliteWorldRepository extends InMemoryWorldRepository {
  close(): void;
  flush(): Promise<void>;
}

export function openSqliteWorldRepository(path = ':memory:'): SqliteWorldRepository {
  const db = new DatabaseSync(path);
  if (path !== ':memory:') {
    try {
      db.exec('PRAGMA journal_mode = WAL;');
      db.exec('PRAGMA synchronous = NORMAL;');
    } catch {
      // WAL mode is not supported in all storage configurations
    }
  }
  db.exec('PRAGMA busy_timeout = 10000;');
  db.exec('CREATE TABLE IF NOT EXISTS repository_snapshot (id INTEGER PRIMARY KEY CHECK (id = 1), payload TEXT NOT NULL);');
  db.exec('CREATE TABLE IF NOT EXISTS repository_collections (name TEXT PRIMARY KEY, payload TEXT NOT NULL);');

  const inner = new InMemoryWorldRepository();
  const collectionCache = new Map<string, string>();

  const collections = db.prepare('SELECT name, payload FROM repository_collections').all() as Array<{ name: string; payload: string }>;
  if (collections.length > 0) {
    const snapshot: Record<string, unknown> = {};
    for (const row of collections) {
      collectionCache.set(row.name, row.payload);
      snapshot[row.name] = JSON.parse(row.payload, reviver);
    }
    inner.loadSnapshot(snapshot as unknown as MemoryRepositorySnapshot);
  } else {
    const existing = db.prepare('SELECT payload FROM repository_snapshot WHERE id = 1').get() as { payload: string } | undefined;
    if (existing?.payload) inner.loadSnapshot(JSON.parse(existing.payload, reviver) as MemoryRepositorySnapshot);
  }

  const stmtCollection = db.prepare('INSERT INTO repository_collections(name, payload) VALUES (?, ?) ON CONFLICT(name) DO UPDATE SET payload = excluded.payload');
  const stmtSnapshot = db.prepare('INSERT INTO repository_snapshot(id, payload) VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET payload = excluded.payload');

  const persist = (): void => {
    const snapshot = inner.exportSnapshot();
    const dirtyCollections: Array<[string, string]> = [];
    for (const [key, value] of Object.entries(snapshot)) {
      const serialized = JSON.stringify(value, replacer);
      if (collectionCache.get(key) !== serialized) {
        dirtyCollections.push([key, serialized]);
      }
    }

    if (dirtyCollections.length === 0) return;

    db.exec('BEGIN IMMEDIATE;');
    try {
      for (const [key, serialized] of dirtyCollections) {
        stmtCollection.run(key, serialized);
      }
      const payload = JSON.stringify(snapshot, replacer);
      stmtSnapshot.run(payload);
      db.exec('COMMIT;');
      for (const [key, serialized] of dirtyCollections) {
        collectionCache.set(key, serialized);
      }
    } catch (err) {
      db.exec('ROLLBACK;');
      throw err;
    }
  };

  let writeQueue: Promise<void> = Promise.resolve();

  const wrapper = new Proxy(inner, {
    get(target, property, receiver) {
      if (property === 'close') {
        return () => {
          persist();
          db.close();
        };
      }
      if (property === 'flush') {
        return async () => {
          await writeQueue;
          persist();
        };
      }
      const value = Reflect.get(target, property, receiver) as unknown;
      if (typeof property !== 'string' || typeof value !== 'function') return value;
      const bound = (value as (...args: unknown[]) => unknown).bind(target);
      if (READ_METHOD.test(property)) return bound;
      return (...args: unknown[]) => {
        const task = writeQueue.then(async () => {
          const result = await bound(...args);
          persist();
          return result;
        });
        writeQueue = task.then(() => undefined, () => undefined);
        return task;
      };
    },
  }) as SqliteWorldRepository;
  return wrapper;
}
