import type {
  World,
  Entity,
  EntityType,
  RelationType,
  Relation,
  WorldEvent,
  WorldMap,
  MapLayer,
  MapFeature,
  ValidationIssue,
  SearchResult,
  Proposal,
  ProposalChange,
  WorldSnapshot,
  CanonStatus,
  TimelineBranch,
  Claim,
  ValidationRule,
  Work,
  Chapter,
  Scene,
  Plotline,
  ContinuityReview,
  ImportInspection,
  ImportCommitResult,
  WorldCheckpoint,
  Foreshadowing,
  ForeshadowingStatus,
  ForeshadowingAuditResult,
  CalendarRecord,
  CalendarVersion,
  CalendarDefinition,
  ConvertedWorldDate,
  MapElement,
} from './types';
import { featureToElement, elementToFeature } from '../components/map-editor/utils/elementAdapter';


function getApiBase(): string {
  if (typeof window !== 'undefined' && (window as unknown as { __WORLDARA_PORT__?: number }).__WORLDARA_PORT__) {
    return `http://127.0.0.1:${(window as unknown as { __WORLDARA_PORT__?: number }).__WORLDARA_PORT__}`;
  }
  return process.env.NEXT_PUBLIC_API_URL ?? 'http://127.0.0.1:4000';
}

const API_BASE = {
  toString() {
    return getApiBase();
  },
};

async function handleResponse<T>(res: Response, fallbackMessage: string): Promise<T> {
  if (!res.ok) {
    let msg = fallbackMessage;
    try {
      const body = await res.json();
      if (body?.error?.message) {
        msg = body.error.message;
      }
    } catch {
      // ignore
    }
    throw new Error(msg);
  }
  const json = await res.json();
  return json.data as T;
}

async function fetchAllPages<T>(url: string, fallbackMessage: string): Promise<T[]> {
  const items: T[] = [];
  const visited = new Set<string>();
  let nextUrl: string | null = url;
  while (nextUrl) {
    if (visited.has(nextUrl)) throw new Error('分页游标重复，已停止加载');
    visited.add(nextUrl);
    const res = await fetch(nextUrl, { cache: 'no-store' });
    if (!res.ok) {
      let message = fallbackMessage;
      try {
        const body = await res.json();
        if (body?.error?.message) message = body.error.message;
      } catch {
        // Keep the user-facing fallback when the response is not JSON.
      }
      throw new Error(message);
    }
    const json = await res.json() as { data?: T[]; page?: { nextCursor?: string | null } };
    if (!Array.isArray(json.data)) throw new Error(`${fallbackMessage}：服务器返回了无效分页数据`);
    items.push(...json.data);
    const cursor = json.page?.nextCursor;
    if (!cursor) break;
    const currentPageUrl: URL = new URL(nextUrl);
    currentPageUrl.searchParams.set('cursor', cursor);
    const followingPageUrl: string = currentPageUrl.toString();
    nextUrl = followingPageUrl;
  }
  return items;
}

export const api = {
  // Worlds
  async listWorlds(includeArchived = false): Promise<World[]> {
    return fetchAllPages(`${API_BASE}/api/v1/worlds${includeArchived ? '?includeArchived=true' : ''}`, '获取世界列表失败');
  },

  async getWorld(worldId: string): Promise<World> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}`, { cache: 'no-store' });
    return handleResponse<World>(res, '获取世界详情失败');
  },

  async createWorld(data: { name: string; genre?: string; description?: string }): Promise<World> {
    const res = await fetch(`${API_BASE}/api/v1/worlds`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: data.name.trim(), genre: data.genre || 'Custom', description: data.description || '' }),
    });
    return handleResponse<World>(res, '创建世界失败');
  },

  async updateWorld(worldId: string, revision: string, data: { name?: string; description?: string }): Promise<World> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', 'if-match': revision },
      body: JSON.stringify(data),
    });
    return handleResponse<World>(res, '更新世界失败');
  },

  async toggleWorldArchive(worldId: string, revision: string, isCurrentlyArchived: boolean): Promise<World> {
    const action = isCurrentlyArchived ? 'restore' : 'archive';
    let res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/${action}`, {
      method: 'POST',
      headers: { 'if-match': revision },
    });
    if (res.status === 409 || res.status === 412) {
      try {
        const freshWorld = await this.getWorld(worldId);
        res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/${action}`, {
          method: 'POST',
          headers: { 'if-match': freshWorld.revision },
        });
      } catch {
        // preserve original response
      }
    }
    return handleResponse<World>(res, isCurrentlyArchived ? '恢复世界失败' : '归档世界失败');
  },

  async deleteWorld(worldId: string, revision: string): Promise<void> {
    let res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}`, {
      method: 'DELETE',
      headers: { 'if-match': revision },
    });
    if (res.status === 409 || res.status === 412) {
      try {
        const freshWorld = await this.getWorld(worldId);
        res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}`, {
          method: 'DELETE',
          headers: { 'if-match': freshWorld.revision },
        });
      } catch {
        // preserve original response
      }
    }
    if (!res.ok) {
      let msg = '删除世界失败';
      try {
        const body = await res.json();
        if (body?.error?.message) msg = body.error.message;
      } catch {
        // ignore
      }
      throw new Error(msg);
    }
  },

  async updateTimeCursor(worldId: string, revision: string, tick: string): Promise<World> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/time-cursor`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json', 'if-match': revision },
      body: JSON.stringify({ tick }),
    });
    return handleResponse<World>(res, '更新时间游标失败');
  },

  // Search
  async searchWorld(worldId: string, query: string, limit = 20): Promise<SearchResult[]> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/search?q=${encodeURIComponent(query)}&limit=${limit}`, {
      cache: 'no-store',
    });
    return handleResponse<SearchResult[]>(res, '搜索失败');
  },

  // Snapshot
  async getSnapshot(worldId: string, atTick: string, entityIds?: string[]): Promise<WorldSnapshot> {
    const query = new URLSearchParams({ atTick });
    if (entityIds && entityIds.length > 0) {
      query.set('entityIds', entityIds.join(','));
    }
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/snapshot?${query.toString()}`, {
      cache: 'no-store',
    });
    return handleResponse<WorldSnapshot>(res, '获取世界快照失败');
  },

  // Entity Types
  async listEntityTypes(worldId: string): Promise<EntityType[]> {
    return fetchAllPages(`${API_BASE}/api/v1/worlds/${worldId}/entity-types`, '获取实体类型失败');
  },

  async createEntityType(
    worldId: string,
    revision: string,
    data: { typeKey: string; label: string; schema: Record<string, unknown> }
  ): Promise<EntityType> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/entity-types`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'if-match': revision },
      body: JSON.stringify(data),
    });
    return handleResponse<EntityType>(res, '创建实体类型失败');
  },

  // Entities
  async listEntities(worldId: string, limit = 2000): Promise<Entity[]> {
    return fetchAllPages(`${API_BASE}/api/v1/worlds/${worldId}/entities?limit=${limit}`, '获取实体列表失败');
  },

  async createEntity(
    worldId: string,
    revision: string,
    data: { typeId: string; name: string; subtitle?: string; document?: Record<string, unknown>; tags?: string[] }
  ): Promise<Entity> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/entities`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'if-match': revision },
      body: JSON.stringify({
        typeId: data.typeId,
        name: data.name.trim(),
        subtitle: data.subtitle || '',
        document: data.document || {},
        tags: data.tags || [],
      }),
    });
    return handleResponse<Entity>(res, '创建实体失败');
  },

  async updateEntity(
    worldId: string,
    entityId: string,
    revision: string,
    data: { name?: string; subtitle?: string; document?: Record<string, unknown>; tags?: string[] }
  ): Promise<Entity> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/entities/${entityId}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', 'if-match': revision },
      body: JSON.stringify(data),
    });
    return handleResponse<Entity>(res, '更新实体失败');
  },

  async deleteEntity(worldId: string, entityId: string, revision: string): Promise<void> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/entities/${entityId}`, {
      method: 'DELETE',
      headers: { 'if-match': revision },
    });
    if (!res.ok) {
      let msg = '删除实体失败';
      try {
        const body = await res.json();
        if (body?.error?.message) msg = body.error.message;
      } catch {
        // ignore
      }
      throw new Error(msg);
    }
  },

  async listBacklinks(worldId: string, entityId: string): Promise<Array<{ entityId: string; name: string }>> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/entities/${entityId}/backlinks`, { cache: 'no-store' });
    return handleResponse(res, '获取反向链接失败');
  },

  async listUnlinkedMentions(worldId: string, entityId: string): Promise<Array<{ name: string; entityId: string }>> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/entities/${entityId}/unlinked-mentions`, { cache: 'no-store' });
    return handleResponse(res, '检测未链接提及失败');
  },

  async linkMention(worldId: string, entityId: string, revision: string, name: string): Promise<Entity> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/entities/${entityId}/link-mention`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'if-match': revision },
      body: JSON.stringify({ name }),
    });
    return handleResponse<Entity>(res, '转为 Wiki 链接失败');
  },

  async updateEntityDocument(
    worldId: string,
    entityId: string,
    revision: string,
    document: Record<string, unknown>
  ): Promise<Entity> {
    return this.updateEntity(worldId, entityId, revision, { document });
  },

  // Relations & Relation Types
  async listRelationTypes(worldId: string): Promise<RelationType[]> {
    return fetchAllPages(`${API_BASE}/api/v1/worlds/${worldId}/relation-types`, '获取关系类型失败');
  },

  async createRelationType(
    worldId: string,
    revision: string,
    data: { forwardLabel: string; inverseLabel?: string; symmetric?: boolean; sourceTypeIds?: string[]; targetTypeIds?: string[] }
  ): Promise<RelationType> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/relation-types`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'if-match': revision },
      body: JSON.stringify({
        forwardLabel: data.forwardLabel.trim(),
        inverseLabel: data.inverseLabel?.trim() || data.forwardLabel.trim(),
        symmetric: data.symmetric ?? false,
        sourceTypeIds: data.sourceTypeIds ?? [],
        targetTypeIds: data.targetTypeIds ?? [],
      }),
    });
    return handleResponse<RelationType>(res, '创建关系类型失败');
  },

  async listRelations(worldId: string, limit = 2000): Promise<Relation[]> {
    return fetchAllPages(`${API_BASE}/api/v1/worlds/${worldId}/relations?limit=${limit}`, '获取实体关系失败');
  },

  async createRelation(
    worldId: string,
    revision: string,
    data: { sourceEntityId: string; targetEntityId: string; relationTypeId: string; description?: string }
  ): Promise<Relation> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/relations`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'if-match': revision },
      body: JSON.stringify({
        sourceEntityId: data.sourceEntityId,
        targetEntityId: data.targetEntityId,
        relationTypeId: data.relationTypeId,
        description: data.description || '',
      }),
    });
    return handleResponse<Relation>(res, '创建关系失败');
  },

  // Events & Timeline
  async listEvents(worldId: string, limit = 2000): Promise<WorldEvent[]> {
    return fetchAllPages(`${API_BASE}/api/v1/worlds/${worldId}/events?limit=${limit}`, '获取事件列表失败');
  },

  async createEvent(
    worldId: string,
    revision: string,
    data: { name: string; eventType?: string; startTick: string; endTick?: string; description?: string; participantIds?: string[] }
  ): Promise<WorldEvent> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/events`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'if-match': revision },
      body: JSON.stringify({
        name: data.name.trim(),
        eventType: data.eventType || 'manual',
        startTick: data.startTick,
        ...(data.endTick ? { endTick: data.endTick } : {}),
        participantIds: data.participantIds ?? [],
        description: data.description || '',
        effects: [],
      }),
    });
    return handleResponse<WorldEvent>(res, '创建事件失败');
  },

  // Maps, Layers & Features
  async listMaps(worldId: string): Promise<WorldMap[]> {
    return fetchAllPages(`${API_BASE}/api/v1/worlds/${worldId}/maps`, '获取地图列表失败');
  },

  async createMap(
    worldId: string,
    revision: string,
    data: { name: string; width: number; height: number; file?: File | null }
  ): Promise<WorldMap> {
    let assetId: string | undefined;
    let currentRevision = revision;

    if (data.file) {
      const uploadRes = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/assets`, {
        method: 'POST',
        headers: {
          'content-type': 'application/octet-stream',
          'x-asset-media-type': data.file.type,
          'x-file-name': data.file.name,
          'if-match': currentRevision,
        },
        body: data.file,
      });
      if (!uploadRes.ok) throw new Error('上传底图资产失败');
      const uploadData = await uploadRes.json();
      assetId = uploadData.data.id;

      // refresh world to get latest revision
      const ref = await this.getWorld(worldId);
      currentRevision = ref.revision;
    }

    let res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/maps`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'if-match': currentRevision },
      body: JSON.stringify({
        name: data.name.trim(),
        width: data.width,
        height: data.height,
        ...(assetId ? { assetId } : {}),
      }),
    });
    if (res.status === 409 || res.status === 412) {
      try {
        const ref = await this.getWorld(worldId);
        currentRevision = ref.revision;
        res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/maps`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'if-match': currentRevision },
          body: JSON.stringify({
            name: data.name.trim(),
            width: data.width,
            height: data.height,
            ...(assetId ? { assetId } : {}),
          }),
        });
      } catch {
        // preserve original response
      }
    }
    return handleResponse<WorldMap>(res, '创建地图失败');
  },

  async deleteMap(worldId: string, revision: string, mapId: string): Promise<void> {
    let currentRevision = revision;
    let res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/maps/${mapId}`, {
      method: 'DELETE',
      headers: {
        'If-Match': currentRevision,
      },
    });
    if (res.status === 409 || res.status === 412) {
      try {
        const refWorld = await this.getWorld(worldId);
        currentRevision = refWorld.revision;
        res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/maps/${mapId}`, {
          method: 'DELETE',
          headers: {
            'If-Match': currentRevision,
          },
        });
      } catch {
        // preserve original response
      }
    }
    if (!res.ok) {
      let msg = '删除地图失败';
      try {
        const err = await res.json();
        if (err?.error?.message) {
          msg = err.error.message;
        } else if (err?.message) {
          msg = err.message;
        }
      } catch {
        // ignore
      }
      throw new Error(msg);
    }
  },

  async listMapLayers(worldId: string, mapId: string): Promise<MapLayer[]> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/maps/${mapId}/layers`, { cache: 'no-store' });
    return handleResponse<MapLayer[]>(res, '获取图层列表失败');
  },

  async createMapLayer(
    worldId: string,
    mapId: string,
    revision: string,
    data: { name: string; kind: 'base' | 'overlay' | 'annotation'; opacity?: number; style?: Record<string, unknown> }
  ): Promise<MapLayer> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/maps/${mapId}/layers`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'if-match': revision },
      body: JSON.stringify({
        name: data.name.trim(),
        kind: data.kind,
        opacity: data.opacity ?? 1,
        style: data.style ?? {},
      }),
    });
    return handleResponse<MapLayer>(res, '创建图层失败');
  },

  async updateMapLayer(
    worldId: string,
    mapId: string,
    layerId: string,
    revision: string,
    patch: { name?: string; visible?: boolean; opacity?: number; style?: Record<string, unknown> }
  ): Promise<MapLayer> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/maps/${mapId}/layers/${layerId}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', 'if-match': revision },
      body: JSON.stringify(patch),
    });
    return handleResponse<MapLayer>(res, '更新图层失败');
  },

  async listMapFeatures(worldId: string, mapId: string): Promise<MapFeature[]> {
    return fetchAllPages(`${API_BASE}/api/v1/worlds/${worldId}/maps/${mapId}/features?limit=2000`, '获取地图要素失败');
  },

  async createMapFeature(
    worldId: string,
    mapId: string,
    revision: string,
    data: {
      kind: 'marker' | 'polygon';
      layerId?: string;
      entityId?: string;
      geometry: { type: string; coordinates: number[] | number[][][] };
    }
  ): Promise<MapFeature> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/maps/${mapId}/features`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'if-match': revision },
      body: JSON.stringify({
        kind: data.kind,
        geometry: data.geometry,
        ...(data.layerId ? { layerId: data.layerId } : {}),
        ...(data.entityId ? { entityId: data.entityId } : {}),
      }),
    });
    return handleResponse<MapFeature>(res, '创建地图要素失败');
  },

  async deleteMapFeature(worldId: string, revision: string, mapId: string, featureId: string): Promise<void> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/maps/${mapId}/features/${featureId}`, {
      method: 'DELETE',
      headers: { 'if-match': revision },
    });
    if (!res.ok) {
      let msg = '删除地图要素失败';
      try {
        const body = await res.json();
        if (body?.error?.message) msg = body.error.message;
      } catch {
        // ignore
      }
      throw new Error(msg);
    }
  },

  // Map Elements 2.0
  async listMapElements(worldId: string, mapId: string): Promise<MapElement[]> {
    const features = await this.listMapFeatures(worldId, mapId);
    return features.map((f) => featureToElement(f));
  },

  async createMapElement(worldId: string, mapId: string, revision: string, element: MapElement): Promise<MapElement> {
    const feat = elementToFeature(element);
    const created = await this.createMapFeature(worldId, mapId, revision, {
      kind: feat.kind as 'marker' | 'polygon',
      geometry: feat.geometry as { type: string; coordinates: number[] | number[][][] },
      ...(feat.layerId ? { layerId: feat.layerId } : {}),
      ...(feat.entityId ? { entityId: feat.entityId } : {}),
    });
    return featureToElement(created);
  },

  async deleteMapElement(worldId: string, revision: string, mapId: string, elementId: string): Promise<void> {
    return this.deleteMapFeature(worldId, revision, mapId, elementId);
  },

  async batchSaveMapElements(
    worldId: string,
    mapId: string,
    revision: string,
    elements: MapElement[]
  ): Promise<void> {
    const features = elements.map((el) => {
      const feat = elementToFeature(el);
      return {
        type: 'Feature',
        geometry: feat.geometry,
        properties: {
          ...feat.properties,
          ...(feat.layerId ? { layerId: feat.layerId } : {}),
          ...(feat.entityId ? { entityId: feat.entityId } : {}),
        },
      };
    });

    let res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/maps/${mapId}/import.geojson?replace=true`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'if-match': revision },
      body: JSON.stringify({
        type: 'FeatureCollection',
        features,
      }),
    });
    if (res.status === 409 || res.status === 412) {
      try {
        const refWorld = await this.getWorld(worldId);
        res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/maps/${mapId}/import.geojson?replace=true`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'if-match': refWorld.revision },
          body: JSON.stringify({
            type: 'FeatureCollection',
            features,
          }),
        });
      } catch {
        // preserve original response
      }
    }
    if (!res.ok) {
      let msg = '批量保存地图元素失败';
      try {
        const body = await res.json();
        if (body?.error?.message) msg = body.error.message;
      } catch {
        // ignore
      }
      throw new Error(msg);
    }
  },

  // Canon & Validation
  async getValidation(worldId: string): Promise<ValidationIssue[]> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/validation`, { cache: 'no-store' });
    if (!res.ok) throw new Error('加载 Canon 校验失败');
    const json = await res.json();
    return (json.data?.issues ?? []) as ValidationIssue[];
  },

  async changeCanonStatus(
    worldId: string,
    revision: string,
    kind: 'entity' | 'fact' | 'relation' | 'event',
    itemId: string,
    status: CanonStatus,
    reason?: string
  ): Promise<unknown> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/canon/${kind}/${itemId}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'if-match': revision },
      body: JSON.stringify({ status, reason: reason || `UI action: changed to ${status}` }),
    });
    return handleResponse(res, '修改 Canon 状态失败');
  },

  // AI Proposals
  async createProposal(
    worldId: string,
    revision: string,
    request: string,
    changes: ProposalChange[] = []
  ): Promise<Proposal> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/ai/proposals`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ request: request.trim(), baseWorldRevision: revision, changes }),
    });
    return handleResponse<Proposal>(res, '创建 AI 提案失败');
  },

  async validateProposal(worldId: string, proposalId: string): Promise<ValidationIssue[]> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/ai/proposals/${proposalId}/validate`, {
      method: 'POST',
    });
    if (!res.ok) throw new Error('校验 Proposal 失败');
    const json = await res.json();
    return (json.data?.issues ?? []) as ValidationIssue[];
  },

  async rejectProposal(worldId: string, proposalId: string): Promise<Proposal> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/ai/proposals/${proposalId}/reject`, {
      method: 'POST',
    });
    return handleResponse<Proposal>(res, '拒绝 Proposal 失败');
  },

  async acceptProposal(worldId: string, proposalId: string, changeIds: string[]): Promise<Proposal> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/ai/proposals/${proposalId}/accept`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ changeIds }),
    });
    return handleResponse<Proposal>(res, '接受 Proposal 变更失败');
  },

  // Export URLs
  getExportUrl(worldId: string, format: 'zip' | 'obsidian.zip' | 'json' | 'md' | 'geojson') {
    return `${API_BASE}/api/v1/worlds/${worldId}/export.${format}`;
  },

  getAssetUrl(worldId: string, assetId: string) {
    return `${API_BASE}/api/v1/worlds/${worldId}/assets/${assetId}`;
  },

  async listBranches(worldId: string): Promise<TimelineBranch[]> {
    return fetchAllPages(`${API_BASE}/api/v1/worlds/${worldId}/branches`, '获取时间线分支失败');
  },

  async createBranch(
    worldId: string,
    revision: string,
    data: {
      name: string;
      status?: TimelineBranch['status'];
      parentBranchId?: string;
      forkTick?: string;
    }
  ): Promise<TimelineBranch> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/branches`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'if-match': revision },
      body: JSON.stringify({
        name: data.name.trim(),
        status: data.status ?? 'sandbox',
        ...(data.parentBranchId ? { parentBranchId: data.parentBranchId } : {}),
        ...(data.forkTick !== undefined && data.forkTick !== '' ? { forkTick: data.forkTick } : {}),
      }),
    });
    return handleResponse<TimelineBranch>(res, '创建时间线分支失败');
  },

  // Calendars & Epoch Conversion
  async listCalendars(worldId: string): Promise<CalendarRecord[]> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/calendars`, { cache: 'no-store' });
    return handleResponse<CalendarRecord[]>(res, '获取历法列表失败');
  },

  async createCalendar(
    worldId: string,
    revision: string,
    data: { name: string; definition: CalendarDefinition }
  ): Promise<{ calendar: CalendarRecord; version: CalendarVersion }> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/calendars`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'if-match': revision },
      body: JSON.stringify(data),
    });
    return handleResponse<{ calendar: CalendarRecord; version: CalendarVersion }>(res, '创建历法失败');
  },

  async listCalendarVersions(worldId: string, calendarId: string): Promise<CalendarVersion[]> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/calendars/${calendarId}/versions`, { cache: 'no-store' });
    return handleResponse<CalendarVersion[]>(res, '获取历法版本失败');
  },

  async createCalendarVersion(
    worldId: string,
    calendarId: string,
    revision: string,
    definition: CalendarDefinition
  ): Promise<CalendarVersion> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/calendars/${calendarId}/versions`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'if-match': revision },
      body: JSON.stringify({ definition }),
    });
    return handleResponse<CalendarVersion>(res, '创建历法新版本失败');
  },

  async setDefaultCalendarVersion(
    worldId: string,
    calendarId: string,
    versionId: string,
    revision: string
  ): Promise<World> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/calendars/${calendarId}/versions/${versionId}/default`, {
      method: 'POST',
      headers: { 'if-match': revision },
    });
    return handleResponse<World>(res, '设置默认历法版本失败');
  },

  async convertCalendar(
    worldId: string,
    data: {
      calendarVersionId?: string | undefined;
      definition?: CalendarDefinition | undefined;
      date?: { year: number; month: number; day: number } | undefined;
      tick?: string | undefined;
    }
  ): Promise<ConvertedWorldDate> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/calendars/convert`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(data),
    });
    return handleResponse<ConvertedWorldDate>(res, '历法时空转换失败');
  },

  async listClaims(worldId: string): Promise<Claim[]> {
    return fetchAllPages(`${API_BASE}/api/v1/worlds/${worldId}/claims?canonStatus=all`, '获取主张失败');
  },

  async createClaim(
    worldId: string,
    revision: string,
    data: { predicateKey: string; value?: string; claimKind?: Claim['claimKind']; truthStatus?: Claim['truthStatus']; subjectEntityId?: string; assertedByEntityId?: string }
  ): Promise<Claim> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/claims`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'if-match': revision },
      body: JSON.stringify({
        predicateKey: data.predicateKey.trim(),
        objectKind: 'scalar',
        value: data.value ?? '',
        claimKind: data.claimKind ?? 'belief',
        truthStatus: data.truthStatus ?? 'unknown',
        ...(data.subjectEntityId ? { subjectEntityId: data.subjectEntityId } : {}),
        ...(data.assertedByEntityId ? { assertedByEntityId: data.assertedByEntityId } : {}),
      }),
    });
    return handleResponse<Claim>(res, '创建主张失败');
  },

  async listRules(worldId: string): Promise<ValidationRule[]> {
    return fetchAllPages(`${API_BASE}/api/v1/worlds/${worldId}/rules`, '获取校验规则失败');
  },

  async createRule(worldId: string, revision: string, data: { name: string; assert: Record<string, unknown>; severity?: string; message?: string }): Promise<ValidationRule> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/rules`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'if-match': revision },
      body: JSON.stringify({
        name: data.name.trim(),
        assert: data.assert,
        severity: data.severity ?? 'warning',
        ...(data.message ? { message: data.message } : {}),
      }),
    });
    return handleResponse<ValidationRule>(res, '创建校验规则失败');
  },

  async listWorks(worldId: string, limit = 2000): Promise<Work[]> {
    return fetchAllPages(`${API_BASE}/api/v1/worlds/${worldId}/works?limit=${limit}`, '获取作品失败');
  },

  async createWork(worldId: string, revision: string, data: { title: string; type?: string; description?: string }): Promise<Work> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/works`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'if-match': revision },
      body: JSON.stringify({ title: data.title.trim(), type: data.type ?? 'novel', ...(data.description ? { description: data.description } : {}) }),
    });
    return handleResponse<Work>(res, '创建作品失败');
  },

  async updateWork(worldId: string, workId: string, revision: string, data: { title?: string; type?: string; description?: string }): Promise<Work> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/works/${workId}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', 'if-match': revision },
      body: JSON.stringify(data),
    });
    return handleResponse<Work>(res, '更新作品失败');
  },

  async deleteWork(worldId: string, workId: string, revision: string): Promise<void> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/works/${workId}`, {
      method: 'DELETE',
      headers: { 'if-match': revision },
    });
    if (!res.ok) {
      let msg = '删除作品失败';
      try {
        const body = await res.json();
        if (body?.error?.message) msg = body.error.message;
      } catch {
        // ignore
      }
      throw new Error(msg);
    }
  },

  async listChapters(worldId: string, workId: string, limit = 2000): Promise<Chapter[]> {
    return fetchAllPages(`${API_BASE}/api/v1/worlds/${worldId}/works/${workId}/chapters?limit=${limit}`, '获取章节失败');
  },

  async createChapter(worldId: string, workId: string, revision: string, title: string): Promise<Chapter> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/works/${workId}/chapters`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'if-match': revision },
      body: JSON.stringify({ title: title.trim() }),
    });
    return handleResponse<Chapter>(res, '创建章节失败');
  },

  async updateChapter(worldId: string, chapterId: string, revision: string, data: { title?: string; orderIndex?: number }): Promise<Chapter> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/chapters/${chapterId}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', 'if-match': revision },
      body: JSON.stringify(data),
    });
    return handleResponse<Chapter>(res, '更新章节失败');
  },

  async deleteChapter(worldId: string, chapterId: string, revision: string): Promise<void> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/chapters/${chapterId}`, {
      method: 'DELETE',
      headers: { 'if-match': revision },
    });
    if (!res.ok) {
      let msg = '删除章节失败';
      try {
        const body = await res.json();
        if (body?.error?.message) msg = body.error.message;
      } catch {
        // ignore
      }
      throw new Error(msg);
    }
  },

  async listScenes(worldId: string, chapterId: string, limit = 2000): Promise<Scene[]> {
    return fetchAllPages(`${API_BASE}/api/v1/worlds/${worldId}/chapters/${chapterId}/scenes?limit=${limit}`, '获取场景失败');
  },

  async createScene(
    worldId: string,
    chapterId: string,
    revision: string,
    data: {
      title?: string;
      orderIndex?: number;
      proseText?: string;
      sceneTick?: string;
      povCharacterId?: string;
      locationEntityId?: string;
      participantEntityIds?: string[];
      plotlineIds?: string[];
    }
  ): Promise<Scene> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/chapters/${chapterId}/scenes`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'if-match': revision },
      body: JSON.stringify({
        title: data.title?.trim() || 'Untitled scene',
        proseText: data.proseText ?? '',
        ...(data.orderIndex !== undefined ? { orderIndex: data.orderIndex } : {}),
        ...(data.sceneTick !== undefined ? { sceneTick: data.sceneTick } : {}),
        ...(data.povCharacterId ? { povCharacterId: data.povCharacterId } : {}),
        ...(data.locationEntityId ? { locationEntityId: data.locationEntityId } : {}),
        ...(data.participantEntityIds ? { participantEntityIds: data.participantEntityIds } : {}),
        ...(data.plotlineIds ? { plotlineIds: data.plotlineIds } : {}),
      }),
    });
    return handleResponse<Scene>(res, '创建场景失败');
  },

  async updateScene(
    worldId: string,
    sceneId: string,
    revision: string,
    data: {
      title?: string;
      orderIndex?: number;
      sceneTick?: string;
      povCharacterId?: string | null;
      locationEntityId?: string | null;
      participantEntityIds?: string[];
      plotlineIds?: string[];
      proseText?: string;
      status?: string;
    }
  ): Promise<Scene> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/scenes/${sceneId}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', 'if-match': revision },
      body: JSON.stringify(data),
    });
    return handleResponse<Scene>(res, '更新场景失败');
  },

  async deleteScene(worldId: string, sceneId: string, revision: string): Promise<void> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/scenes/${sceneId}`, {
      method: 'DELETE',
      headers: { 'if-match': revision },
    });
    if (!res.ok) {
      let msg = '删除场景失败';
      try {
        const body = await res.json();
        if (body?.error?.message) msg = body.error.message;
      } catch {
        // ignore
      }
      throw new Error(msg);
    }
  },

  async listPlotlines(worldId: string): Promise<Plotline[]> {
    return fetchAllPages(`${API_BASE}/api/v1/worlds/${worldId}/plotlines`, '获取剧情线失败');
  },

  async createPlotline(
    worldId: string,
    revision: string,
    data: {
      title: string;
      summary?: string;
      status?: string;
      currentStage?: string;
      characterEntityIds?: string[];
      eventIds?: string[];
    }
  ): Promise<Plotline> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/plotlines`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'if-match': revision },
      body: JSON.stringify({
        title: data.title.trim(),
        summary: data.summary?.trim() ?? '',
        status: data.status ?? 'active',
        currentStage: data.currentStage ?? 'setup',
        characterEntityIds: data.characterEntityIds ?? [],
        eventIds: data.eventIds ?? [],
      }),
    });
    return handleResponse<Plotline>(res, '创建剧情线失败');
  },

  async updatePlotline(
    worldId: string,
    plotlineId: string,
    revision: string,
    data: Partial<{
      title: string;
      summary: string;
      status: string;
      currentStage: string;
      characterEntityIds: string[];
      eventIds: string[];
    }>
  ): Promise<Plotline> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/plotlines/${plotlineId}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', 'if-match': revision },
      body: JSON.stringify(data),
    });
    return handleResponse<Plotline>(res, '更新剧情线失败');
  },

  async deletePlotline(worldId: string, plotlineId: string, revision: string): Promise<void> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/plotlines/${plotlineId}`, {
      method: 'DELETE',
      headers: { 'if-match': revision },
    });
    if (!res.ok) {
      let msg = '删除剧情线失败';
      try {
        const body = await res.json();
        if (body?.error?.message) msg = body.error.message;
      } catch {
        // ignore
      }
      throw new Error(msg);
    }
  },

  // Foreshadowings
  async listForeshadowings(worldId: string, plotlineId?: string): Promise<Foreshadowing[]> {
    const url = plotlineId
      ? `${API_BASE}/api/v1/worlds/${worldId}/foreshadowings?plotlineId=${encodeURIComponent(plotlineId)}`
      : `${API_BASE}/api/v1/worlds/${worldId}/foreshadowings`;
    return fetchAllPages(url, '获取伏笔列表失败');
  },

  async createForeshadowing(
    worldId: string,
    revision: string,
    data: {
      title: string;
      description?: string | undefined;
      setupSceneId: string;
      setupTick?: string | undefined;
      payoffSceneId?: string | undefined;
      payoffTick?: string | undefined;
      relatedEntityIds?: string[] | undefined;
      plotlineId?: string | undefined;
      status?: ForeshadowingStatus | undefined;
    }
  ): Promise<Foreshadowing> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/foreshadowings`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'if-match': revision },
      body: JSON.stringify({
        title: data.title.trim(),
        description: data.description?.trim() ?? '',
        setupSceneId: data.setupSceneId,
        ...(data.setupTick !== undefined && data.setupTick !== '' ? { setupTick: data.setupTick } : {}),
        ...(data.payoffSceneId ? { payoffSceneId: data.payoffSceneId } : {}),
        ...(data.payoffTick !== undefined && data.payoffTick !== '' ? { payoffTick: data.payoffTick } : {}),
        relatedEntityIds: data.relatedEntityIds ?? [],
        ...(data.plotlineId ? { plotlineId: data.plotlineId } : {}),
        status: data.status ?? 'open',
      }),
    });
    return handleResponse<Foreshadowing>(res, '创建伏笔失败');
  },

  async updateForeshadowing(
    worldId: string,
    foreshadowingId: string,
    revision: string,
    data: Partial<{
      title: string;
      description: string;
      setupSceneId: string;
      setupTick: string | undefined;
      payoffSceneId: string | null | undefined;
      payoffTick: string | null | undefined;
      relatedEntityIds: string[];
      plotlineId: string | null | undefined;
      status: ForeshadowingStatus;
    }>
  ): Promise<Foreshadowing> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/foreshadowings/${foreshadowingId}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', 'if-match': revision },
      body: JSON.stringify(data),
    });
    return handleResponse<Foreshadowing>(res, '更新伏笔失败');
  },

  async deleteForeshadowing(worldId: string, foreshadowingId: string, revision: string): Promise<void> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/foreshadowings/${foreshadowingId}`, {
      method: 'DELETE',
      headers: { 'if-match': revision },
    });
    if (!res.ok) {
      let msg = '删除伏笔失败';
      try {
        const body = await res.json();
        if (body?.error?.message) msg = body.error.message;
      } catch {
        // ignore
      }
      throw new Error(msg);
    }
  },

  async auditForeshadowings(worldId: string): Promise<ForeshadowingAuditResult> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/foreshadowings/audit`, { cache: 'no-store' });
    return handleResponse<ForeshadowingAuditResult>(res, '审计伏笔失败');
  },

  async reviewSceneContinuity(worldId: string, sceneId: string): Promise<ContinuityReview> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/scenes/${sceneId}/continuity-review`, { method: 'POST' });
    return handleResponse<ContinuityReview>(res, '连续性审查失败');
  },

  // Imports
  async inspectImportZip(file: File | ArrayBuffer): Promise<ImportInspection> {
    const body = file instanceof File ? await file.arrayBuffer() : file;
    const res = await fetch(`${API_BASE}/api/v1/imports/inspect.zip`, {
      method: 'POST',
      headers: { 'content-type': 'application/zip' },
      body,
    });
    return handleResponse<ImportInspection>(res, '检查导入 ZIP 包失败');
  },

  async commitImportZip(file: File | ArrayBuffer): Promise<ImportCommitResult> {
    const body = file instanceof File ? await file.arrayBuffer() : file;
    const res = await fetch(`${API_BASE}/api/v1/imports/commit.zip`, {
      method: 'POST',
      headers: { 'content-type': 'application/zip' },
      body,
    });
    return handleResponse<ImportCommitResult>(res, '执行 ZIP 导入失败');
  },

  async inspectImportJson(bundleJson: string | Record<string, unknown>): Promise<ImportInspection> {
    const body = typeof bundleJson === 'string' ? bundleJson : JSON.stringify(bundleJson);
    const res = await fetch(`${API_BASE}/api/v1/imports/inspect`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body,
    });
    return handleResponse<ImportInspection>(res, '检查导入 JSON 失败');
  },

  async commitImportJson(bundleJson: string | Record<string, unknown>, name?: string): Promise<ImportCommitResult> {
    const parsedBundle = typeof bundleJson === 'string' ? JSON.parse(bundleJson) : bundleJson;
    const res = await fetch(`${API_BASE}/api/v1/imports/commit`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ bundle: parsedBundle, ...(name ? { name } : {}) }),
    });
    return handleResponse<ImportCommitResult>(res, '执行 JSON 导入失败');
  },

  // Checkpoints
  async createCheckpoint(worldId: string, label: string, description?: string): Promise<WorldCheckpoint> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/checkpoints`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ label: label.trim(), description: description?.trim() ?? '' }),
    });
    return handleResponse<WorldCheckpoint>(res, '创建世界检查点失败');
  },

  async listCheckpoints(worldId: string): Promise<WorldCheckpoint[]> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/checkpoints`, { cache: 'no-store' });
    return handleResponse<WorldCheckpoint[]>(res, '获取检查点列表失败');
  },

  async deleteCheckpoint(worldId: string, checkpointId: string): Promise<void> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/checkpoints/${checkpointId}`, {
      method: 'DELETE',
    });
    if (!res.ok) throw new Error('删除检查点失败');
  },

  async restoreCheckpoint(worldId: string, checkpointId: string): Promise<{ world: World }> {
    const res = await fetch(`${API_BASE}/api/v1/worlds/${worldId}/checkpoints/${checkpointId}/restore`, {
      method: 'POST',
    });
    return handleResponse<{ world: World }>(res, '从检查点恢复世界失败');
  },
};
