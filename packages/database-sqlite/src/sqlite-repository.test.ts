import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { WorldApplicationService } from '@world-codex/application';
import { registerRepositoryContract } from '../../application/src/repository-contract';
import { openSqliteWorldRepository } from './sqlite-repository';

registerRepositoryContract('sqlite', () => openSqliteWorldRepository(':memory:'));

describe('sqlite persistence', () => {
  it('reloads worlds after closing and reopening the file', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'world-codex-sqlite-'));
    const path = join(directory, 'world.sqlite');
    const first = openSqliteWorldRepository(path);
    const clock = { now: () => new Date('2026-01-01T00:00:00.000Z') };
    const ids = { next: () => crypto.randomUUID() };
    const app = new WorldApplicationService(first, ids, clock);
    const world = await app.createWorld({ name: 'Portable Local', slug: 'portable-local' });
    first.close();

    const second = openSqliteWorldRepository(path);
    const restored = new WorldApplicationService(second, ids, clock);
    const restoredWorld = await restored.getWorld(world.id);
    expect(restoredWorld.name).toBe('Portable Local');
    expect(restoredWorld.createdAt).toBeInstanceOf(Date);
    expect(restoredWorld.createdAt.toISOString()).toBe('2026-01-01T00:00:00.000Z');
    second.close();
  });

  it('revives legacy string dates as Date objects', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'world-codex-sqlite-legacy-'));
    const path = join(directory, 'world.sqlite');
    const { DatabaseSync } = await import('node:sqlite');
    const directDb = new DatabaseSync(path);
    directDb.exec('CREATE TABLE repository_collections (name TEXT PRIMARY KEY, payload TEXT NOT NULL);');
    const legacyPayload = JSON.stringify([
      {
        id: 'legacy-world-id',
        name: 'Legacy World',
        slug: 'legacy-world',
        description: '',
        genre: 'Sci-Fi',
        canonStrategy: 'strict',
        defaultCalendarVersionId: null,
        currentTick: { $bigint: '0' },
        revision: { $bigint: '1' },
        createdAt: '2026-01-01T12:00:00.000Z',
        updatedAt: '2026-01-01T12:00:00.000Z',
        archivedAt: null,
      },
    ]);
    directDb.prepare('INSERT INTO repository_collections (name, payload) VALUES (?, ?)').run('worlds', legacyPayload);
    directDb.close();

    const repo = openSqliteWorldRepository(path);
    const worlds = await repo.listWorlds();
    expect(worlds.length).toBe(1);
    expect(worlds[0].createdAt).toBeInstanceOf(Date);
    expect(worlds[0].createdAt.toISOString()).toBe('2026-01-01T12:00:00.000Z');
    repo.close();
  });

  it('populates chunked collections and falls back to snapshot if collections table is cleared', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'world-codex-sqlite-chunk-'));
    const path = join(directory, 'world.sqlite');
    const first = openSqliteWorldRepository(path);
    const clock = { now: () => new Date('2026-01-01T00:00:00.000Z') };
    const ids = { next: () => crypto.randomUUID() };
    const app = new WorldApplicationService(first, ids, clock);
    const world = await app.createWorld({ name: 'Chunked World', slug: 'chunked-world' });
    first.close();

    // Verify collections table exists and has rows
    const { DatabaseSync } = await import('node:sqlite');
    const directDb = new DatabaseSync(path);
    const collections = directDb.prepare('SELECT name FROM repository_collections').all() as Array<{ name: string }>;
    expect(collections.length).toBeGreaterThan(0);
    expect(collections.some((c) => c.name === 'worlds')).toBe(true);

    // Simulate legacy DB by wiping repository_collections
    directDb.exec('DELETE FROM repository_collections;');
    directDb.close();

    // Reopen and ensure fallback to repository_snapshot works
    const third = openSqliteWorldRepository(path);
    const fallbackRestored = new WorldApplicationService(third, ids, clock);
    expect((await fallbackRestored.getWorld(world.id)).name).toBe('Chunked World');
    third.close();
  });

  it('supports explicit flush() and safe close', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'world-codex-sqlite-flush-'));
    const path = join(directory, 'world.sqlite');
    const repo = openSqliteWorldRepository(path);
    const clock = { now: () => new Date('2026-01-01T00:00:00.000Z') };
    const ids = { next: () => crypto.randomUUID() };
    const app = new WorldApplicationService(repo, ids, clock);

    await app.createWorld({ name: 'Flush World', slug: 'flush-world' });
    await repo.flush();

    const { DatabaseSync } = await import('node:sqlite');
    const directDb = new DatabaseSync(path);
    const row = directDb.prepare('SELECT payload FROM repository_collections WHERE name = ?').get('worlds') as { payload: string };
    expect(row).toBeDefined();
    expect(row.payload).toContain('Flush World');
    directDb.close();
    repo.close();
  });

  it('handles high volume entity batch operations without corruption', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'world-codex-sqlite-stress-'));
    const path = join(directory, 'world.sqlite');
    const repo = openSqliteWorldRepository(path);
    const clock = { now: () => new Date('2026-01-01T00:00:00.000Z') };
    const ids = { next: () => crypto.randomUUID() };
    const app = new WorldApplicationService(repo, ids, clock);

    const world = await app.createWorld({ name: 'Stress World', slug: 'stress-world' });
    const types = await repo.listEntityTypes(world.id);
    const charType = types.find((t) => t.typeKey === 'character') ?? types[0];

    const BATCH_SIZE = 50;
    for (let i = 0; i < BATCH_SIZE; i++) {
      await repo.createEntity(
        {
          id: crypto.randomUUID(),
          worldId: world.id,
          typeId: charType.id,
          name: `Character ${i}`,
          slug: `character-${i}`,
          summary: `Summary of character ${i}`,
          tags: ['stress', `batch-${i % 10}`],
          customFields: { power: i * 10 },
          now: new Date('2026-01-01T00:00:00.000Z'),
        },
        BigInt(i + 1)
      );
    }
    await repo.flush();

    // Verify in-memory count
    const list = await repo.listEntities(world.id);
    expect(list.length).toBe(BATCH_SIZE);

    repo.close();

    // Reopen from disk to verify complete durability
    const reopened = openSqliteWorldRepository(path);
    const reopenedList = await reopened.listEntities(world.id);
    expect(reopenedList.length).toBe(BATCH_SIZE);
    expect(reopenedList.some((e) => e.name === 'Character 42')).toBe(true);
    reopened.close();
  });
});
