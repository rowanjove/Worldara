import { randomUUID } from 'node:crypto';
import { appendFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { CanonApplicationService, WorldApplicationService, InMemoryWorldRepository, TemporalApplicationService, type CanonTarget } from '@world-codex/application';
import { createPool, PostgresWorldRepository, runMigrations } from '@world-codex/database';
import { openSqliteWorldRepository } from '@world-codex/database-sqlite';
import { validateWorld, validateIncremental, type ValidationContext } from '@world-codex/validator';
import type { ChangeSet, IncrementalValidationResult, ValidationIssue } from '@world-codex/domain';
import { createApp, createFileAssetStore } from './app';
import { createProposalProviderFromEnv } from '@world-codex/ai';

function getDataDirectory(): string {
  const dir = process.env.WORLD_CODEX_DATA_DIR ?? path.resolve(process.cwd(), 'data');
  mkdirSync(dir, { recursive: true });
  return dir;
}

function setupCrashHandler(dataDir: string): void {
  const logDir = path.resolve(dataDir, 'logs');
  mkdirSync(logDir, { recursive: true });
  const crashFile = path.resolve(logDir, 'backend-crash.log');

  const logCrash = (type: string, error: unknown) => {
    const timestamp = new Date().toISOString();
    const message = error instanceof Error ? `${error.stack || error.message}` : String(error);
    const content = `\n[${timestamp}] [FATAL] [${type}]\n${message}\n----------------------------------------\n`;
    try {
      appendFileSync(crashFile, content, 'utf8');
      console.error(`[FATAL] Crash logged to ${crashFile}:`, message);
    } catch (e) {
      console.error('Failed to write crash log:', e);
    }
  };

  process.on('uncaughtException', (err) => {
    logCrash('UNCAUGHT_EXCEPTION', err);
    process.exit(1);
  });

  process.on('unhandledRejection', (reason) => {
    logCrash('UNHANDLED_REJECTION', reason);
  });
}

function createRepository() {
  if (process.env.DATABASE_URL) {
    console.log('World Codex API using PostgreSQL');
    return new PostgresWorldRepository(createPool());
  }
  if (process.env.WORLD_CODEX_STORE === 'memory') {
    console.warn('WORLD_CODEX_STORE=memory; API is using a volatile in-memory repository.');
    return new InMemoryWorldRepository();
  }
  const dataDir = getDataDirectory();
  const sqlitePath = process.env.WORLD_CODEX_SQLITE_PATH ?? path.resolve(dataDir, 'world-codex.sqlite');
  mkdirSync(path.dirname(sqlitePath), { recursive: true });
  console.log(`World Codex API using SQLite at ${sqlitePath}`);
  return openSqliteWorldRepository(sqlitePath);
}

async function main(): Promise<void> {
  const dataDir = getDataDirectory();
  setupCrashHandler(dataDir);
  if (process.env.DATABASE_URL && process.env.MIGRATE_ON_START === '1') {
    console.log('World Codex API running PostgreSQL migrations before startup');
    await runMigrations();
  }
  const repository = createRepository();
  if (!process.env.DATABASE_URL && process.env.NODE_ENV === 'production') {
    console.warn('[World Codex] Running with SQLite in production mode (single-process desktop/embedded). For multi-process server clusters, configure DATABASE_URL.');
  }
  const clock = { now: () => new Date() };
  const service = new WorldApplicationService(repository, { next: randomUUID }, clock);
  const temporal = new TemporalApplicationService(repository, { next: randomUUID }, clock);
  const validateWorldState = async (worldId: string, candidates: CanonTarget[] = [], changeSet?: ChangeSet): Promise<ValidationIssue[]> => {
  const world = await repository.getWorld(worldId);
  if (!world) return [{ ruleCode: 'WORLD_ACCESS_DENIED', severity: 'blocker', relatedIds: [worldId], message: 'World not found', evidence: [] }];
  const [entities, entityTypes, facts, relationTypes, relations, events, rules] = await Promise.all([
    repository.listEntities(worldId), repository.listEntityTypes(worldId), repository.listFacts(worldId), repository.listRelationTypes(worldId), repository.listRelations(worldId), repository.listEvents(worldId), repository.listValidationRules(worldId),
  ]);
  const stagedByKind = {
    entity: new Map(candidates.filter((item) => 'typeId' in item).map((item) => [item.id, item])),
    fact: new Map(candidates.filter((item) => 'predicateKey' in item).map((item) => [item.id, item])),
    relation: new Map(candidates.filter((item) => 'relationTypeId' in item).map((item) => [item.id, item])),
    event: new Map(candidates.filter((item) => 'eventType' in item).map((item) => [item.id, item])),
  };
  const replace = <T extends { id: string }>(items: T[], staged: Map<string, CanonTarget>): T[] => items.map((item) => (staged.get(item.id) ?? item) as T);
  const context: ValidationContext = {
    world,
    entities: replace(entities, stagedByKind.entity),
    entityTypes,
    facts: replace(facts, stagedByKind.fact),
    relationTypes,
    relations: replace(relations, stagedByKind.relation),
    events: replace(events, stagedByKind.event),
    rules,
  };
  if (changeSet) {
    return validateIncremental(context, changeSet, rules).issues;
  }
  return validateWorld(context, rules);
  };

  const validateWorldIncrementalState = async (worldId: string, changeSet: ChangeSet): Promise<IncrementalValidationResult> => {
  const world = await repository.getWorld(worldId);
  if (!world) {
    return {
      issues: [{ ruleCode: 'WORLD_ACCESS_DENIED', severity: 'blocker', relatedIds: [worldId], message: 'World not found', evidence: [] }],
      affectedRuleCodes: ['WORLD_ACCESS_DENIED'],
      skippedRuleCodes: [],
      impactedEntityIds: [],
      isIncremental: true,
    };
  }
  const [entities, entityTypes, facts, relationTypes, relations, events, rules] = await Promise.all([
    repository.listEntities(worldId), repository.listEntityTypes(worldId), repository.listFacts(worldId), repository.listRelationTypes(worldId), repository.listRelations(worldId), repository.listEvents(worldId), repository.listValidationRules(worldId),
  ]);
  return validateIncremental({ world, entities, entityTypes, facts, relationTypes, relations, events, rules }, changeSet, rules);
  };

  const canon = new CanonApplicationService(repository, clock, (worldId, target, _status, stagedTargets, changeSet) => validateWorldState(worldId, stagedTargets ?? [target], changeSet));
  const checkpointDir = process.env.WORLD_CODEX_CHECKPOINT_DIR ?? path.resolve(dataDir, 'checkpoints');
  const assetDir = process.env.ASSET_STORAGE_DIR ?? path.resolve(dataDir, 'assets');
  const app = createApp(service, temporal, canon, (worldId) => validateWorldState(worldId), repository, createFileAssetStore(assetDir), createProposalProviderFromEnv(), repository, validateWorldIncrementalState, checkpointDir);
  const port = Number(process.env.API_PORT ?? 4000);
  const host = process.env.API_HOST ?? '127.0.0.1';
  const loopbackHosts = new Set(['127.0.0.1', 'localhost', '::1', '[::1]']);
  if (!loopbackHosts.has(host) && !process.env.WORLD_CODEX_API_TOKEN) throw new Error('WORLD_CODEX_API_TOKEN must be configured when API_HOST is not loopback');

  await app.listen({ host, port });
  console.log(`World Codex API listening on http://${host}:${port}`);
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
