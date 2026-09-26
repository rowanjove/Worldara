type RpcRequest = { id?: string | number; method?: string; params?: { name?: string; arguments?: Record<string, unknown> } };
const apiBase = (process.env.WORLD_CODEX_API_URL ?? 'http://127.0.0.1:4000').replace(/\/$/, '');
const token = process.env.WORLD_CODEX_MCP_TOKEN;
const allowProposalCreate = process.env.WORLD_CODEX_MCP_ALLOW_PROPOSALS === 'true';
const scopedWorldIds = new Set((process.env.WORLD_CODEX_MCP_WORLD_IDS ?? '').split(',').map((value) => value.trim()).filter(Boolean));

export const tools = [
  { name: 'world_list', description: 'List worlds visible to the configured API identity.', inputSchema: { type: 'object', properties: {} } },
  { name: 'world_get', description: 'Read one explicitly selected world and its current revision.', inputSchema: { type: 'object', required: ['worldId'], properties: { worldId: { type: 'string' } } } },
  { name: 'world_search', description: 'Search entities and facts in one explicitly selected world.', inputSchema: { type: 'object', required: ['worldId', 'q'], properties: { worldId: { type: 'string' }, q: { type: 'string' }, limit: { type: 'integer', minimum: 1, maximum: 100 } } } },
  { name: 'entity_get', description: 'Read one entity from an explicitly selected world.', inputSchema: { type: 'object', required: ['worldId', 'entityId'], properties: { worldId: { type: 'string' }, entityId: { type: 'string' } } } },
  { name: 'timeline_query', description: 'Read facts, relations, and events intersecting a world tick range.', inputSchema: { type: 'object', required: ['worldId', 'fromTick', 'toTick'], properties: { worldId: { type: 'string' }, fromTick: { type: 'string' }, toTick: { type: 'string' }, canonStatus: { type: 'string', enum: ['canon', 'pending', 'retconned', 'draft', 'all'] } } } },
  { name: 'branch_list', description: 'List timeline branches for an explicitly selected world.', inputSchema: { type: 'object', required: ['worldId'], properties: { worldId: { type: 'string' } } } },
  { name: 'world_snapshot', description: 'Read a Canon snapshot at a signed world tick, optionally as of a specific revision or on a timeline branch.', inputSchema: { type: 'object', required: ['worldId', 'atTick'], properties: { worldId: { type: 'string' }, atTick: { type: 'string' }, asOfRevision: { type: 'string', description: 'Transaction-time cut-off (revision number).' }, branchId: { type: 'string', description: 'Timeline branch ID. Defaults to the main branch.' } } } },
  { name: 'claim_list', description: 'List claims (subjective beliefs, rumors, official records) for an explicitly selected world, optionally filtered by subject, assertor, kind, or truth status.', inputSchema: { type: 'object', required: ['worldId'], properties: { worldId: { type: 'string' }, subjectEntityId: { type: 'string' }, assertedByEntityId: { type: 'string' }, claimKind: { type: 'string', enum: ['belief', 'rumor', 'official_record', 'testimony', 'prophecy', 'legend', 'secret', 'hypothesis'] }, truthStatus: { type: 'string', enum: ['true', 'false', 'disputed', 'unknown', 'author_undecided'] }, canonStatus: { type: 'string', enum: ['draft', 'pending', 'canon', 'retconned', 'all'] }, branchId: { type: 'string' } } } },
  { name: 'canon_validate', description: 'Run deterministic Canon validation for one explicitly selected world.', inputSchema: { type: 'object', required: ['worldId'], properties: { worldId: { type: 'string' } } } },
  { name: 'canon_validate_incremental', description: 'Run dependency-aware incremental Canon validation for a scoped changeSet in one world.', inputSchema: { type: 'object', required: ['worldId', 'changeSet'], properties: { worldId: { type: 'string' }, changeSet: { type: 'object', properties: { entityIds: { type: 'array', items: { type: 'string' } }, factIds: { type: 'array', items: { type: 'string' } }, predicates: { type: 'array', items: { type: 'string' } }, relationIds: { type: 'array', items: { type: 'string' } }, relationTypeIds: { type: 'array', items: { type: 'string' } }, eventIds: { type: 'array', items: { type: 'string' } }, ruleIds: { type: 'array', items: { type: 'string' } } } } } } },
  { name: 'rule_list', description: 'List world validation rules for an explicitly selected world.', inputSchema: { type: 'object', required: ['worldId'], properties: { worldId: { type: 'string' } } } },
  { name: 'rule_test', description: 'Test a validation rule against current world state without persisting it.', inputSchema: { type: 'object', required: ['worldId', 'assert'], properties: { worldId: { type: 'string' }, name: { type: 'string' }, target: { type: 'string', enum: ['entity', 'fact', 'relation', 'event', 'world'] }, targetSelector: { type: 'object' }, when: { type: 'object' }, assert: { type: 'object' }, message: { type: 'string' }, severity: { type: 'string', enum: ['info', 'suggestion', 'warning', 'error', 'blocker'] }, includeDrafts: { type: 'boolean' } } } },
  { name: 'ai_proposal_create', description: 'Create an offline structured AI proposal for review; it never writes Canon directly.', inputSchema: { type: 'object', required: ['worldId', 'request', 'baseWorldRevision'], properties: { worldId: { type: 'string' }, request: { type: 'string' }, baseWorldRevision: { type: 'string' }, atTick: { type: 'string' }, changes: { type: 'array' } } } },
  { name: 'work_list', description: 'List narrative works in an explicitly selected world.', inputSchema: { type: 'object', required: ['worldId'], properties: { worldId: { type: 'string' } } } },
  { name: 'scene_get', description: 'Read one narrative scene from an explicitly selected world.', inputSchema: { type: 'object', required: ['worldId', 'sceneId'], properties: { worldId: { type: 'string' }, sceneId: { type: 'string' } } } },
  { name: 'scene_snapshot', description: 'Read a Canon snapshot reconstructed at the exact time and context of a scene.', inputSchema: { type: 'object', required: ['worldId', 'sceneId'], properties: { worldId: { type: 'string' }, sceneId: { type: 'string' } } } },
  { name: 'continuity_review', description: 'Run deterministic continuity review on a scene to detect dead character appearance, unborn characters, location conflicts, and premature knowledge.', inputSchema: { type: 'object', required: ['worldId', 'sceneId'], properties: { worldId: { type: 'string' }, sceneId: { type: 'string' } } } },
  { name: 'map_spatial_overview', description: 'Read spatial overview of a world map including layers, features, regions, landmarks, routes, and statistics.', inputSchema: { type: 'object', required: ['worldId', 'mapId'], properties: { worldId: { type: 'string' }, mapId: { type: 'string' } } } },
  { name: 'map_nearby_locations', description: 'Query spatial locations and elements near a coordinate (x, y) within a search radius.', inputSchema: { type: 'object', required: ['worldId', 'mapId', 'x', 'y'], properties: { worldId: { type: 'string' }, mapId: { type: 'string' }, x: { type: 'number' }, y: { type: 'number' }, radius: { type: 'number', description: 'Search radius in pixels. Default 300.' }, limit: { type: 'integer', description: 'Max results. Default 20.' } } } },
  { name: 'map_hex_distance', description: 'Calculate axial and cube distance between two hex grid coordinates (q1, r1) and (q2, r2).', inputSchema: { type: 'object', required: ['q1', 'r1', 'q2', 'r2'], properties: { q1: { type: 'number' }, r1: { type: 'number' }, q2: { type: 'number' }, r2: { type: 'number' } } } },
  { name: 'map_region_containment', description: 'Query which regions or territories contain a specific (x, y) coordinate on a world map using ray-casting point-in-polygon containment.', inputSchema: { type: 'object', required: ['worldId', 'mapId', 'x', 'y'], properties: { worldId: { type: 'string' }, mapId: { type: 'string' }, x: { type: 'number' }, y: { type: 'number' } } } },
];

const MAX_API_RESPONSE_BYTES = 4 * 1024 * 1024;
const MAX_STDIN_LINE_BYTES = 1 * 1024 * 1024;
const MAX_QUEUED_REQUESTS = 100;
const API_REQUEST_TIMEOUT_MS = 30_000;

async function fetchApi(input: string, init: RequestInit = {}): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), API_REQUEST_TIMEOUT_MS);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function readApiJson(response: Response): Promise<unknown> {
  const reader = response.body?.getReader();
  const chunks: Buffer[] = [];
  let total = 0;
  if (reader) {
    try {
      while (true) {
        const part = await reader.read();
        if (part.done) break;
        total += part.value.byteLength;
        if (total > MAX_API_RESPONSE_BYTES) {
          await reader.cancel().catch(() => undefined);
          throw new Error('API response exceeded the configured size limit');
        }
        chunks.push(Buffer.from(part.value));
      }
    } finally {
      reader.releaseLock();
    }
  }
  const text = reader ? Buffer.concat(chunks).toString('utf8') : await response.text();
  if (!reader && Buffer.byteLength(text, 'utf8') > MAX_API_RESPONSE_BYTES) throw new Error('API response exceeded the configured size limit');
  let body: unknown;
  try { body = JSON.parse(text); } catch { body = { message: text.slice(0, 500) }; }
  if (!response.ok) {
    const message = body && typeof body === 'object' && 'error' in body && body.error && typeof body.error === 'object' && 'message' in body.error
      ? String(body.error.message)
      : `API request failed with HTTP ${response.status}`;
    throw new Error(message);
  }
  return body;
}

export function calculateHexDistance(q1: number, r1: number, q2: number, r2: number): number {
  const s1 = -q1 - r1;
  const s2 = -q2 - r2;
  return Math.max(Math.abs(q1 - q2), Math.abs(r1 - r2), Math.abs(s1 - s2));
}

export function isPointInPolygon(x: number, y: number, ring: Array<[number, number]>): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i]![0]!;
    const yi = ring[i]![1]!;
    const xj = ring[j]![0]!;
    const yj = ring[j]![1]!;
    const intersect = ((yi > y) !== (yj > y)) && (x < ((xj - xi) * (y - yi)) / (yj - yi) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

async function callTool(name: string, args: Record<string, unknown>): Promise<unknown> {
  if (name === 'map_hex_distance') {
    const q1 = typeof args.q1 === 'number' ? args.q1 : Number(args.q1) || 0;
    const r1 = typeof args.r1 === 'number' ? args.r1 : Number(args.r1) || 0;
    const q2 = typeof args.q2 === 'number' ? args.q2 : Number(args.q2) || 0;
    const r2 = typeof args.r2 === 'number' ? args.r2 : Number(args.r2) || 0;
    const distance = calculateHexDistance(q1, r1, q2, r2);
    return {
      from: { q: q1, r: r1, s: -q1 - r1 },
      to: { q: q2, r: r2, s: -q2 - r2 },
      distance,
      steps: distance,
    };
  }

  const worldId = typeof args.worldId === 'string' ? args.worldId : '';
  const headers: Record<string, string> = { accept: 'application/json' };
  if (token) headers.authorization = `Bearer ${token}`;
  if (name === 'world_list') {
    const response = await fetchApi(`${apiBase}/api/v1/worlds`, { headers });
    const body = await readApiJson(response) as { data?: Array<{ id?: string }> };
    return scopedWorldIds.size === 0 || !Array.isArray(body.data)
      ? body
      : { ...body, data: body.data.filter((world) => typeof world.id === 'string' && scopedWorldIds.has(world.id)) };
  }
  if (!worldId) throw new Error('worldId is required; MCP never selects a world implicitly');
  if (scopedWorldIds.size > 0 && !scopedWorldIds.has(worldId)) throw new Error('worldId is outside the configured MCP scope');
  if (name === 'world_get') {
    const response = await fetchApi(`${apiBase}/api/v1/worlds/${encodeURIComponent(worldId)}`, { headers });
    return await readApiJson(response);
  }
  if (name === 'world_search') {
    const q = typeof args.q === 'string' ? args.q : '';
    const limit = typeof args.limit === 'number' ? args.limit : 20;
    const response = await fetchApi(`${apiBase}/api/v1/worlds/${encodeURIComponent(worldId)}/search?q=${encodeURIComponent(q)}&limit=${limit}`, { headers });
    return await readApiJson(response);
  }
  if (name === 'entity_get') {
    const entityId = typeof args.entityId === 'string' ? args.entityId : '';
    if (!entityId) throw new Error('entityId is required');
    const response = await fetchApi(`${apiBase}/api/v1/worlds/${encodeURIComponent(worldId)}/entities/${encodeURIComponent(entityId)}`, { headers });
    return await readApiJson(response);
  }
  if (name === 'timeline_query') {
    const fromTick = typeof args.fromTick === 'string' || typeof args.fromTick === 'number' ? String(args.fromTick) : '';
    const toTick = typeof args.toTick === 'string' || typeof args.toTick === 'number' ? String(args.toTick) : '';
    const canonStatus = typeof args.canonStatus === 'string' ? `&canonStatus=${encodeURIComponent(args.canonStatus)}` : '';
    const response = await fetchApi(`${apiBase}/api/v1/worlds/${encodeURIComponent(worldId)}/timeline?fromTick=${encodeURIComponent(fromTick)}&toTick=${encodeURIComponent(toTick)}${canonStatus}`, { headers });
    return await readApiJson(response);
  }
  if (name === 'branch_list') {
    const response = await fetchApi(`${apiBase}/api/v1/worlds/${encodeURIComponent(worldId)}/branches`, { headers });
    return await readApiJson(response);
  }
  if (name === 'world_snapshot') {
    const atTick = typeof args.atTick === 'string' || typeof args.atTick === 'number' ? String(args.atTick) : '';
    const asOfRevision = typeof args.asOfRevision === 'string' || typeof args.asOfRevision === 'number' ? `&asOfRevision=${encodeURIComponent(String(args.asOfRevision))}` : '';
    const branchId = typeof args.branchId === 'string' && args.branchId ? `&branchId=${encodeURIComponent(args.branchId)}` : '';
    const response = await fetchApi(`${apiBase}/api/v1/worlds/${encodeURIComponent(worldId)}/snapshot?atTick=${encodeURIComponent(atTick)}${asOfRevision}${branchId}`, { headers });
    return await readApiJson(response);
  }
  if (name === 'claim_list') {
    const params = new URLSearchParams();
    if (typeof args.subjectEntityId === 'string' && args.subjectEntityId) params.set('subjectEntityId', args.subjectEntityId);
    if (typeof args.assertedByEntityId === 'string' && args.assertedByEntityId) params.set('assertedByEntityId', args.assertedByEntityId);
    if (typeof args.claimKind === 'string' && args.claimKind) params.set('claimKind', args.claimKind);
    if (typeof args.truthStatus === 'string' && args.truthStatus) params.set('truthStatus', args.truthStatus);
    if (typeof args.canonStatus === 'string' && args.canonStatus) params.set('canonStatus', args.canonStatus);
    if (typeof args.branchId === 'string' && args.branchId) params.set('branchId', args.branchId);
    const query = params.toString() ? `?${params.toString()}` : '';
    const response = await fetchApi(`${apiBase}/api/v1/worlds/${encodeURIComponent(worldId)}/claims${query}`, { headers });
    return await readApiJson(response);
  }
  if (name === 'canon_validate') {
    const response = await fetchApi(`${apiBase}/api/v1/worlds/${encodeURIComponent(worldId)}/validation`, { headers });
    return await readApiJson(response);
  }
  if (name === 'canon_validate_incremental') {
    const changeSet = args.changeSet && typeof args.changeSet === 'object' ? args.changeSet : {};
    const response = await fetchApi(`${apiBase}/api/v1/worlds/${encodeURIComponent(worldId)}/validation/incremental`, {
      method: 'POST',
      headers: { ...headers, 'content-type': 'application/json' },
      body: JSON.stringify({ changeSet }),
    });
    return await readApiJson(response);
  }
  if (name === 'rule_list') {
    const response = await fetchApi(`${apiBase}/api/v1/worlds/${encodeURIComponent(worldId)}/rules`, { headers });
    return await readApiJson(response);
  }
  if (name === 'rule_test') {
    const payload: Record<string, unknown> = {
      assert: args.assert,
      ...(typeof args.name === 'string' ? { name: args.name } : {}),
      ...(typeof args.target === 'string' ? { target: args.target } : {}),
      ...(args.targetSelector && typeof args.targetSelector === 'object' ? { targetSelector: args.targetSelector } : {}),
      ...(args.when && typeof args.when === 'object' ? { when: args.when } : {}),
      ...(typeof args.message === 'string' ? { message: args.message } : {}),
      ...(typeof args.severity === 'string' ? { severity: args.severity } : {}),
      ...(typeof args.includeDrafts === 'boolean' ? { includeDrafts: args.includeDrafts } : {}),
    };
    const response = await fetchApi(`${apiBase}/api/v1/worlds/${encodeURIComponent(worldId)}/rules/test`, {
      method: 'POST',
      headers: { ...headers, 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return await readApiJson(response);
  }
  if (name === 'ai_proposal_create') {
    if (!allowProposalCreate) throw new Error('Proposal creation is disabled; set WORLD_CODEX_MCP_ALLOW_PROPOSALS=true for an explicitly scoped MCP identity');
    const baseWorldRevision = typeof args.baseWorldRevision === 'number' || typeof args.baseWorldRevision === 'string'
      ? String(args.baseWorldRevision)
      : '';
    const payload: Record<string, unknown> = { request: args.request, baseWorldRevision };
    if (typeof args.atTick === 'string' || typeof args.atTick === 'number') payload.atTick = String(args.atTick);
    if (Array.isArray(args.changes)) payload.changes = args.changes;
    const response = await fetchApi(`${apiBase}/api/v1/worlds/${encodeURIComponent(worldId)}/ai/proposals`, { method: 'POST', headers: { ...headers, 'content-type': 'application/json' }, body: JSON.stringify(payload) });
    return await readApiJson(response);
  }
  if (name === 'work_list') {
    const response = await fetchApi(`${apiBase}/api/v1/worlds/${encodeURIComponent(worldId)}/works`, { headers });
    return await readApiJson(response);
  }
  if (name === 'scene_get') {
    const sceneId = typeof args.sceneId === 'string' ? args.sceneId : '';
    if (!sceneId) throw new Error('sceneId is required');
    const response = await fetchApi(`${apiBase}/api/v1/worlds/${encodeURIComponent(worldId)}/scenes/${encodeURIComponent(sceneId)}`, { headers });
    return await readApiJson(response);
  }
  if (name === 'scene_snapshot') {
    const sceneId = typeof args.sceneId === 'string' ? args.sceneId : '';
    if (!sceneId) throw new Error('sceneId is required');
    const response = await fetchApi(`${apiBase}/api/v1/worlds/${encodeURIComponent(worldId)}/scenes/${encodeURIComponent(sceneId)}/snapshot`, { headers });
    return await readApiJson(response);
  }
  if (name === 'continuity_review') {
    const sceneId = typeof args.sceneId === 'string' ? args.sceneId : '';
    if (!sceneId) throw new Error('sceneId is required');
    const response = await fetchApi(`${apiBase}/api/v1/worlds/${encodeURIComponent(worldId)}/scenes/${encodeURIComponent(sceneId)}/continuity-review`, { method: 'POST', headers });
    return await readApiJson(response);
  }
  if (name === 'map_spatial_overview') {
    const mapId = typeof args.mapId === 'string' ? args.mapId : '';
    if (!mapId) throw new Error('mapId is required');

    const [mapsRes, layersRes, featuresRes] = await Promise.all([
      fetchApi(`${apiBase}/api/v1/worlds/${encodeURIComponent(worldId)}/maps`, { headers }),
      fetchApi(`${apiBase}/api/v1/worlds/${encodeURIComponent(worldId)}/maps/${encodeURIComponent(mapId)}/layers`, { headers }),
      fetchApi(`${apiBase}/api/v1/worlds/${encodeURIComponent(worldId)}/maps/${encodeURIComponent(mapId)}/features?pageSize=1000`, { headers }),
    ]);

    const mapsBody = (await readApiJson(mapsRes)) as { data?: Array<{ id: string; name: string; width: number; height: number }> };
    const mapInfo = mapsBody.data?.find(m => m.id === mapId);
    const layersBody = (await readApiJson(layersRes)) as { data?: Array<{ id: string; name: string; kind: string }> };
    const featuresBody = (await readApiJson(featuresRes)) as {
      data?: Array<{
        id: string;
        kind: string;
        entityId?: string;
        geometry: { type: string; coordinates: unknown };
        properties?: Record<string, unknown>;
      }>;
    };

    const features = featuresBody.data || [];
    const regions = features.filter(f => f.kind === 'polygon').map(f => {
      const props = f.properties || {};
      return {
        id: f.id,
        name: (props.name as string) || (props.label as string) || '未命名区域',
        category: (props.category as string) || 'custom',
        ...(f.entityId ? { entityId: f.entityId } : {}),
        metadata: props.metadata,
      };
    });

    const landmarks = features.filter(f => f.kind === 'marker' || f.geometry.type === 'Point').map(f => {
      const props = f.properties || {};
      const coords = Array.isArray(f.geometry.coordinates) ? f.geometry.coordinates : [0, 0];
      return {
        id: f.id,
        label: (props.label as string) || (props.name as string) || '地标',
        x: coords[0],
        y: coords[1],
        ...(f.entityId ? { entityId: f.entityId } : {}),
        metadata: props.metadata,
      };
    });

    const routes = features.filter(f => f.kind === 'polyline' || f.geometry.type === 'LineString').map(f => {
      const props = f.properties || {};
      const coords = Array.isArray(f.geometry.coordinates) ? f.geometry.coordinates : [];
      return {
        id: f.id,
        name: (props.name as string) || (props.label as string) || '路线',
        waypointCount: coords.length,
      };
    });

    return {
      map: mapInfo || { id: mapId, name: '未知地图' },
      layers: layersBody.data || [],
      statistics: {
        totalFeatures: features.length,
        regionCount: regions.length,
        landmarkCount: landmarks.length,
        routeCount: routes.length,
        boundEntitiesCount: features.filter(f => Boolean(f.entityId)).length,
      },
      regions,
      landmarks: landmarks.slice(0, 50),
      routes,
    };
  }
  if (name === 'map_nearby_locations') {
    const mapId = typeof args.mapId === 'string' ? args.mapId : '';
    if (!mapId) throw new Error('mapId is required');
    const x = typeof args.x === 'number' ? args.x : Number(args.x) || 0;
    const y = typeof args.y === 'number' ? args.y : Number(args.y) || 0;
    const radius = typeof args.radius === 'number' ? args.radius : 300;
    const limit = typeof args.limit === 'number' ? args.limit : 20;

    const response = await fetchApi(`${apiBase}/api/v1/worlds/${encodeURIComponent(worldId)}/maps/${encodeURIComponent(mapId)}/features?limit=1000`, { headers });
    const body = (await readApiJson(response)) as {
      data?: Array<{
        id: string;
        kind: string;
        entityId?: string;
        geometry: { type: string; coordinates: unknown };
        properties?: Record<string, unknown>;
      }>;
    };
    const features = body.data || [];

    const nearby: Array<{ id: string; kind: string; name: string; x: number; y: number; distance: number; entityId?: string }> = [];

    for (const f of features) {
      let fx = 0;
      let fy = 0;

      if (f.geometry.type === 'Point' && Array.isArray(f.geometry.coordinates)) {
        fx = Number(f.geometry.coordinates[0]) || 0;
        fy = Number(f.geometry.coordinates[1]) || 0;
      } else if (f.geometry.type === 'Polygon' && Array.isArray(f.geometry.coordinates)) {
        const ring = (f.geometry.coordinates[0] as Array<[number, number]>) || [];
        if (ring.length > 0) {
          fx = ring.reduce((sum, p) => sum + (p[0] || 0), 0) / ring.length;
          fy = ring.reduce((sum, p) => sum + (p[1] || 0), 0) / ring.length;
        }
      } else if (f.geometry.type === 'LineString' && Array.isArray(f.geometry.coordinates)) {
        const pts = (f.geometry.coordinates as Array<[number, number]>) || [];
        if (pts.length > 0) {
          fx = pts.reduce((sum, p) => sum + (p[0] || 0), 0) / pts.length;
          fy = pts.reduce((sum, p) => sum + (p[1] || 0), 0) / pts.length;
        }
      }

      const dist = Math.hypot(fx - x, fy - y);
      if (dist <= radius) {
        const props = f.properties || {};
        nearby.push({
          id: f.id,
          kind: f.kind,
          name: (props.label as string) || (props.name as string) || f.kind,
          x: Math.round(fx),
          y: Math.round(fy),
          distance: Math.round(dist * 10) / 10,
          ...(f.entityId ? { entityId: f.entityId } : {}),
        });
      }
    }

    nearby.sort((a, b) => a.distance - b.distance);

    return {
      origin: { x, y },
      radius,
      count: nearby.length,
      locations: nearby.slice(0, limit),
    };
  }
  if (name === 'map_region_containment') {
    const mapId = typeof args.mapId === 'string' ? args.mapId : '';
    if (!mapId) throw new Error('mapId is required');
    const x = typeof args.x === 'number' ? args.x : Number(args.x) || 0;
    const y = typeof args.y === 'number' ? args.y : Number(args.y) || 0;

    const response = await fetchApi(`${apiBase}/api/v1/worlds/${encodeURIComponent(worldId)}/maps/${encodeURIComponent(mapId)}/features?limit=1000`, { headers });
    const body = (await readApiJson(response)) as {
      data?: Array<{
        id: string;
        kind: string;
        entityId?: string;
        geometry: { type: string; coordinates: unknown };
        properties?: Record<string, unknown>;
      }>;
    };
    const features = body.data || [];

    const containingRegions: Array<{ id: string; name: string; category: string; entityId?: string; properties?: Record<string, unknown> }> = [];

    for (const f of features) {
      if (f.geometry.type === 'Polygon' && Array.isArray(f.geometry.coordinates)) {
        const ring = (f.geometry.coordinates[0] as Array<[number, number]>) || [];
        if (ring.length >= 3 && isPointInPolygon(x, y, ring)) {
          const props = f.properties || {};
          containingRegions.push({
            id: f.id,
            name: (props.name as string) || (props.label as string) || '未命名区域',
            category: (props.category as string) || 'custom',
            ...(f.entityId ? { entityId: f.entityId } : {}),
            properties: props,
          });
        }
      }
    }

    return {
      point: { x, y },
      containedInRegions: containingRegions,
      isContained: containingRegions.length > 0,
    };
  }
  throw new Error(`Unknown tool: ${name}`);
}

function writeResponse(response: unknown): void { process.stdout.write(`${JSON.stringify(response)}\n`); }

async function processLine(line: string): Promise<void> {
  try {
    const request = JSON.parse(line) as RpcRequest;
    if (request.method === 'initialize') writeResponse({ jsonrpc: '2.0', id: request.id ?? null, result: { protocolVersion: '2025-06-18', capabilities: { tools: { listChanged: false } }, serverInfo: { name: 'world-codex-mcp', version: '1.0.0' } } });
    else if (request.method === 'notifications/initialized') return;
    else if (request.method === 'health') writeResponse({ jsonrpc: '2.0', id: request.id ?? null, result: { status: 'ok', service: 'world-codex-mcp' } });
    else if (request.method === 'tools/list') writeResponse({ jsonrpc: '2.0', id: request.id ?? null, result: { tools } });
    else if (request.method === 'tools/call' && request.params?.name) {
      try { const result = await callTool(request.params.name, request.params.arguments ?? {}); writeResponse({ jsonrpc: '2.0', id: request.id ?? null, result: { content: [{ type: 'json', json: result }] } }); }
      catch (error) { writeResponse({ jsonrpc: '2.0', id: request.id ?? null, error: { code: -32001, message: error instanceof Error ? error.message : 'Tool call failed' } }); }
    } else writeResponse({ jsonrpc: '2.0', id: request.id ?? null, error: { code: -32601, message: 'Method not found' } });
  } catch { writeResponse({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Invalid JSON' } }); }
}

let queuedRequests = 0;
let processing = Promise.resolve();
function enqueueLine(line: string): void {
  if (Buffer.byteLength(line, 'utf8') > MAX_STDIN_LINE_BYTES) {
    writeResponse({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Request line exceeded the configured size limit' } });
    return;
  }
  if (queuedRequests >= MAX_QUEUED_REQUESTS) {
    writeResponse({ jsonrpc: '2.0', id: null, error: { code: -32002, message: 'Too many queued MCP requests' } });
    return;
  }
  queuedRequests += 1;
  processing = processing.then(() => processLine(line)).finally(() => { queuedRequests -= 1; });
}

let inputBuffer = '';
let discardingOversizedLine = false;
process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk: string) => {
  inputBuffer += chunk;
  while (true) {
    const newline = inputBuffer.indexOf('\n');
    if (newline < 0) {
      if (!discardingOversizedLine && Buffer.byteLength(inputBuffer, 'utf8') > MAX_STDIN_LINE_BYTES) {
        discardingOversizedLine = true;
        inputBuffer = '';
        writeResponse({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Request line exceeded the configured size limit' } });
      }
      break;
    }
    const line = inputBuffer.slice(0, newline).replace(/\r$/, '');
    inputBuffer = inputBuffer.slice(newline + 1);
    if (discardingOversizedLine) { discardingOversizedLine = false; continue; }
    enqueueLine(line);
  }
});
process.stdin.on('end', () => {
  if (inputBuffer && !discardingOversizedLine) enqueueLine(inputBuffer.replace(/\r$/, ''));
});
