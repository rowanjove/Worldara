'use client';

import React, { useEffect, useState, useCallback } from 'react';
import type {
  World,
  Entity,
  EntityType,
  Relation,
  RelationType,
  WorldEvent,
  WorldMap,
  MapLayer,
  ValidationIssue,
  Proposal,
  ProposalChange,
  SearchResult,
  CanonStatus,
  Claim,
  TimelineBranch,
  ValidationRule,
  Work,
} from '../lib/types';
import { api } from '../lib/api';
import { Sidebar, type NavTab } from '../components/layout/Sidebar';
import { TopNavbar } from '../components/layout/TopNavbar';
import { GlobalSearchModal } from '../components/layout/GlobalSearchModal';
import { WorldDashboard } from '../components/overview/WorldDashboard';
import { EntityWorkspace } from '../components/entities/EntityWorkspace';
import { GraphWorkspace } from '../components/graph/GraphWorkspace';
import { TimelineWorkspace } from '../components/timeline/TimelineWorkspace';
import { MapWorkspace } from '../components/map/MapWorkspace';
import { CanonWorkspace } from '../components/canon/CanonWorkspace';
import { ProposalWorkspace } from '../components/ai/ProposalWorkspace';
import { SchemaWorkspace } from '../components/schema/SchemaWorkspace';
import { KnowledgeWorkspace } from '../components/knowledge/KnowledgeWorkspace';
import { ManuscriptWorkspace } from '../components/manuscript/ManuscriptWorkspace';
import { SettingsWorkspace } from '../components/settings/SettingsWorkspace';
import { WorldBibleExportModal } from '../components/export/WorldBibleExportModal';
import { PublicWikiShowcase } from '../components/wiki/PublicWikiShowcase';
import { ToastContainer, type ToastItem } from '../components/ui/Toast';
import { CreateEntityModal } from '../components/entities/CreateEntityModal';
import { TutorialModal } from '../components/tutorial/TutorialModal';
import { ImportWorldModal } from '../components/layout/ImportWorldModal';
import { IconClock, IconWorldara } from '../components/ui/Icons';
import { getInitialTheme, applyTheme, type ThemeMode } from '../lib/theme';

export default function HomePage() {

  // 全局世界状态
  const [worlds, setWorlds] = useState<World[]>([]);
  const [activeWorld, setActiveWorld] = useState<World | null>(null);
  const [loading, setLoading] = useState(true);

  // 主题状态（默认浅色，不随系统）
  const [theme, setTheme] = useState<ThemeMode>('light');

  useEffect(() => {
    setTheme(getInitialTheme());
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      return next;
    });
  }, []);

  const handleSetTheme = useCallback((newTheme: ThemeMode) => {
    setTheme(newTheme);
    applyTheme(newTheme);
  }, []);

  // 导航模块
  const [currentTab, setCurrentTab] = useState<NavTab>('overview');

  // 教程模态框状态
  const [tutorialOpen, setTutorialOpen] = useState(false);

  // 当前世界业务数据集
  const [entities, setEntities] = useState<Entity[]>([]);
  const [entityTypes, setEntityTypes] = useState<EntityType[]>([]);
  const [relations, setRelations] = useState<Relation[]>([]);
  const [relationTypes, setRelationTypes] = useState<RelationType[]>([]);
  const [events, setEvents] = useState<WorldEvent[]>([]);
  const [maps, setMaps] = useState<WorldMap[]>([]);
  const [mapLayers, setMapLayers] = useState<Record<string, MapLayer[]>>({});
  const [issues, setIssues] = useState<ValidationIssue[]>([]);
  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [claims, setClaims] = useState<Claim[]>([]);
  const [branches, setBranches] = useState<TimelineBranch[]>([]);
  const [activeBranchId, setActiveBranchId] = useState<string>('');
  const [rules, setRules] = useState<ValidationRule[]>([]);
  const [works, setWorks] = useState<Work[]>([]);

  // 全局搜索弹窗与时间游标
  const [searchOpen, setSearchOpen] = useState(false);
  const [cursorTick, setCursorTick] = useState('0');

  // 快捷创建实体与导入模态框
  const [quickCreateEntityOpen, setQuickCreateEntityOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);

  // 导出与维基展厅状态
  const [worldBibleExportOpen, setWorldBibleExportOpen] = useState(false);
  const [wikiShowcaseOpen, setWikiShowcaseOpen] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('mode') === 'showcase') {
        setWikiShowcaseOpen(true);
      }
    }
  }, []);

  // 侧边栏折叠状态（响应式自适应并记忆偏好）
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('worldara_sidebar_collapsed');
      if (saved !== null) return saved === 'true';
      return window.innerWidth < 1024;
    }
    return false;
  });

  const handleToggleSidebar = useCallback(() => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        localStorage.setItem('worldara_sidebar_collapsed', String(next));
      }
      return next;
    });
  }, []);

  // 跨模块选中的实体（用于地图/关系图谱/搜索联动呼出实体详情抽屉）
  const [selectedEntityId, setSelectedEntityId] = useState<string | null>(null);


  const handleSelectEntity = useCallback((entityId: string | null) => {
    setSelectedEntityId(entityId);
    if (entityId) {
      setCurrentTab('entities');
    }
  }, []);

  // 消息提示反馈
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const showToast = useCallback((message: string, type: 'error' | 'success' | 'info' = 'info') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // 加载所有世界
  const loadWorlds = useCallback(async (selectWorldId?: string) => {
    setLoading(true);
    try {
      const list = await api.listWorlds(true);
      setWorlds(list);
      if (list.length > 0) {
        if (selectWorldId) {
          const match = list.find((w) => w.id === selectWorldId);
          setActiveWorld(match ?? list[0] ?? null);
        } else {
          setActiveWorld((cur) => (cur ? list.find((w) => w.id === cur.id) ?? list[0] ?? null : list[0] ?? null));
        }
      } else {
        setActiveWorld(null);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : '无法获取世界列表', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  // 加载当前世界的所有详情数据
  const loadWorldData = useCallback(async (world: World) => {
    setCursorTick(world.currentTick ?? '0');
    const failedModules: string[] = [];
    const catchWithLog = <T,>(p: Promise<T>, fallback: T, name: string): Promise<T> =>
      p.catch((err) => {
        console.warn(`[Worldara] Failed to load ${name}:`, err);
        failedModules.push(name);
        return fallback;
      });

    try {
      const [
        ents,
        types,
        rels,
        relTypes,
        evts,
        mapList,
        validationIssues,
        claimList,
        branchList,
        ruleList,
        workList,
      ] = await Promise.all([
        catchWithLog(api.listEntities(world.id), [], '实体档案'),
        catchWithLog(api.listEntityTypes(world.id), [], '实体类型'),
        catchWithLog(api.listRelations(world.id), [], '关系网络'),
        catchWithLog(api.listRelationTypes(world.id), [], '关系类型'),
        catchWithLog(api.listEvents(world.id), [], '历史事件'),
        catchWithLog(api.listMaps(world.id), [], '世界地图'),
        catchWithLog(api.getValidation(world.id), [], '正典校验'),
        catchWithLog(api.listClaims(world.id), [], '知识主张'),
        catchWithLog(api.listBranches(world.id), [], '时间线分支'),
        catchWithLog(api.listRules(world.id), [], '正典规则'),
        catchWithLog(api.listWorks(world.id), [], '作品手稿'),
      ]);

      if (failedModules.length > 0) {
        showToast(`部分模块数据加载失败（${failedModules.slice(0, 3).join('、')}${failedModules.length > 3 ? '等' : ''}），请检查后端服务`, 'error');
      }

      setEntities(ents);
      setEntityTypes(types);
      setRelations(rels);
      setRelationTypes(relTypes);
      setEvents(evts);
      setMaps(mapList);
      setIssues(validationIssues);
      setClaims(claimList);
      setBranches(branchList);
      setRules(ruleList);
      setWorks(workList);

      // 加载每个地图的图层
      if (mapList.length > 0) {
        const layerEntries = await Promise.all(
          mapList.map(async (m) => {
            try {
              const layers = await api.listMapLayers(world.id, m.id);
              return [m.id, layers] as const;
            } catch {
              return [m.id, []] as const;
            }
          })
        );
        setMapLayers(Object.fromEntries(layerEntries));
      } else {
        setMapLayers({});
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : '加载世界数据失败', 'error');
    }
  }, [showToast]);

  useEffect(() => {
    void loadWorlds();
  }, [loadWorlds]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let notified = false;
    const checkPort = () => {
      const p = (window as unknown as { __WORLDARA_PORT__?: number }).__WORLDARA_PORT__;
      if (p && p !== 4000 && !notified) {
        notified = true;
        showToast(`检测到默认端口 4000 已被占用，已自动切换至端口 ${p} 启动，服务正常运行`, 'info');
        return true;
      }
      return false;
    };
    if (!checkPort()) {
      const timer = setInterval(() => {
        const p = (window as unknown as { __WORLDARA_PORT__?: number }).__WORLDARA_PORT__;
        if (p) {
          clearInterval(timer);
          if (p !== 4000 && !notified) {
            notified = true;
            showToast(`检测到默认端口 4000 已被占用，已自动切换至端口 ${p} 启动，服务正常运行`, 'info');
          }
        }
      }, 100);
      return () => clearInterval(timer);
    }
  }, [showToast]);

  useEffect(() => {
    if (activeWorld) {
      void loadWorldData(activeWorld);
    } else {
      setEntities([]);
      setEntityTypes([]);
      setRelations([]);
      setRelationTypes([]);
      setEvents([]);
      setMaps([]);
      setMapLayers({});
      setIssues([]);
      setClaims([]);
      setBranches([]);
      setRules([]);
      setWorks([]);
    }
  }, [activeWorld?.id, loadWorldData]);

  // 世界创建
  async function handleCreateWorld(name: string, genre: string) {
    try {
      const created = await api.createWorld({ name, genre });
      showToast(`世界「${created.name}」已成功创建`, 'success');
      await loadWorlds(created.id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : '创建世界失败', 'error');
    }
  }

  // 归档状态切换
  async function handleToggleArchive() {
    if (!activeWorld) return;
    try {
      let currentRevision = activeWorld.revision;
      let isCurrentlyArchived = Boolean(activeWorld.archivedAt);
      try {
        const latest = await api.getWorld(activeWorld.id);
        currentRevision = latest.revision;
        isCurrentlyArchived = Boolean(latest.archivedAt);
      } catch {
        // fallback to state revision
      }
      const updated = await api.toggleWorldArchive(activeWorld.id, currentRevision, isCurrentlyArchived);
      setActiveWorld(updated);
      showToast(isCurrentlyArchived ? '世界已恢复编辑状态' : '世界已归档为只读模式', 'success');
      await loadWorlds(updated.id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : '归档操作失败', 'error');
    }
  }

  // 删除世界
  async function handleDeleteWorld(worldId: string) {
    if (!activeWorld) return;
    try {
      let currentRevision = activeWorld.revision;
      try {
        const latest = await api.getWorld(worldId);
        currentRevision = latest.revision;
      } catch {
        // fallback
      }
      await api.deleteWorld(worldId, currentRevision);
      showToast(`世界「${activeWorld.name}」已彻底删除`, 'info');
      const remainingWorlds = worlds.filter((w) => w.id !== worldId);
      setWorlds(remainingWorlds);
      if (remainingWorlds.length > 0) {
        await loadWorlds(remainingWorlds[0]!.id);
      } else {
        setActiveWorld(null);
        await loadWorlds();
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : '删除世界失败', 'error');
      throw err;
    }
  }

  // 时间游标更新
  async function handleUpdateCursor(newTick: string) {
    if (!activeWorld) return;
    try {
      const updated = await api.updateTimeCursor(activeWorld.id, activeWorld.revision, newTick);
      setActiveWorld(updated);
      setCursorTick(newTick);
      showToast(`世界时间已更新至 Tick ${newTick}`, 'success');
      await loadWorlds(updated.id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : '时间游标更新失败', 'error');
    }
  }

  // 实体创建
  async function handleCreateEntity(data: {
    typeId: string;
    name: string;
    subtitle: string;
    document: Record<string, unknown>;
  }) {
    if (!activeWorld) return;
    try {
      const created = await api.createEntity(activeWorld.id, activeWorld.revision, data);
      setEntities((prev) => [...prev, created]);
      showToast(`实体「${data.name}」已录入`, 'success');
      await loadWorlds(activeWorld.id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : '录入实体失败', 'error');
      throw err;
    }
  }

  // 实体档案扩写更新
  async function handleUpdateEntityDocument(
    entityId: string,
    document: Record<string, unknown>
  ) {
    if (!activeWorld) return;
    try {
      const updated = await api.updateEntityDocument(activeWorld.id, entityId, activeWorld.revision, document);
      setEntities((prev) => prev.map((e) => (e.id === entityId ? updated : e)));
      showToast('实体档案更新成功', 'success');
      await loadWorlds(activeWorld.id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : '更新实体档案失败', 'error');
      throw err;
    }
  }

  // 实体字段编辑更新
  async function handleUpdateEntity(
    entityId: string,
    patch: { name?: string; subtitle?: string; tags?: string[]; document?: Record<string, unknown> }
  ) {
    if (!activeWorld) return;
    try {
      const updated = await api.updateEntity(activeWorld.id, entityId, activeWorld.revision, patch);
      setEntities((prev) => prev.map((e) => (e.id === entityId ? updated : e)));
      showToast('实体已成功更新', 'success');
      await loadWorlds(activeWorld.id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : '更新实体失败', 'error');
      throw err;
    }
  }

  // 实体删除
  async function handleDeleteEntity(entityId: string) {
    if (!activeWorld) return;
    try {
      await api.deleteEntity(activeWorld.id, entityId, activeWorld.revision);
      setEntities((prev) => prev.filter((e) => e.id !== entityId));
      showToast('实体已成功删除', 'success');
      await loadWorlds(activeWorld.id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : '删除实体失败', 'error');
      throw err;
    }
  }

  // 实体类型创建
  async function handleCreateEntityType(data: {
    typeKey: string;
    label: string;
    schema: Record<string, unknown>;
  }) {
    if (!activeWorld) return;
    try {
      const created = await api.createEntityType(activeWorld.id, activeWorld.revision, data);
      setEntityTypes((prev) => [...prev, created]);
      showToast(`实体类型「${data.label}」已创建`, 'success');
      await loadWorlds(activeWorld.id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : '创建类型失败', 'error');
      throw err;
    }
  }

  // 建立实体关系
  async function handleCreateRelation(data: {
    sourceEntityId: string;
    targetEntityId: string;
    relationTypeId: string;
    description: string;
  }) {
    if (!activeWorld) return;
    try {
      const created = await api.createRelation(activeWorld.id, activeWorld.revision, data);
      setRelations((prev) => [...prev, created]);
      showToast('实体关系已确立', 'success');
      await loadWorlds(activeWorld.id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : '建立关系失败', 'error');
      throw err;
    }
  }

  // 关系类型创建
  async function handleCreateRelationType(data: {
    forwardLabel: string;
    inverseLabel: string;
    symmetric: boolean;
  }) {
    if (!activeWorld) return;
    try {
      const created = await api.createRelationType(activeWorld.id, activeWorld.revision, data);
      setRelationTypes((prev) => [...prev, created]);
      showToast(`关系类型「${data.forwardLabel}」已定义`, 'success');
      await loadWorlds(activeWorld.id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : '创建关系类型失败', 'error');
      throw err;
    }
  }

  // 事件创建
  async function handleCreateEvent(data: {
    name: string;
    eventType: string;
    startTick: string;
    endTick?: string;
    description: string;
    participantIds: string[];
  }) {
    if (!activeWorld) return;
    try {
      const created = await api.createEvent(activeWorld.id, activeWorld.revision, data);
      setEvents((prev) => [...prev, created]);
      showToast(`历史事件「${data.name}」已记载`, 'success');
      await loadWorlds(activeWorld.id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : '记载事件失败', 'error');
      throw err;
    }
  }

  // 地图创建
  async function handleCreateMap(data: {
    name: string;
    width: number;
    height: number;
    file: File | null;
    backgroundColor?: string | undefined;
    gridType?: string | undefined;
  }): Promise<WorldMap | undefined> {
    if (!activeWorld) return;
    try {
      const freshWorld = await api.getWorld(activeWorld.id);
      const created = await api.createMap(activeWorld.id, freshWorld.revision, data);

      // 检查并更新新地图自带的基础图层（由 Repository 自动生成的 Default 图层），持久化背景色与网格样式
      let baseLayer: MapLayer | undefined;
      try {
        const layers = await api.listMapLayers(activeWorld.id, created.id);
        const existingBase = layers.find((l) => l.kind === 'base') || layers[0];
        if (existingBase) {
          const refWorld = await api.getWorld(activeWorld.id);
          baseLayer = await api.updateMapLayer(activeWorld.id, created.id, existingBase.id, refWorld.revision, {
            name: '基础图层',
            style: {
              backgroundColor: data.backgroundColor || '#18191c',
              gridType: data.gridType || 'hex-flat',
            },
          });
        }
      } catch (layerErr) {
        console.warn('Failed to update default base layer style for new map:', layerErr);
      }

      setMaps((prev) => [...prev, created]);
      if (baseLayer) {
        setMapLayers((prev) => ({
          ...prev,
          [created.id]: [baseLayer!],
        }));
      }

      showToast(`地图「${data.name}」已创建`, 'success');
      const updatedWorld = await api.getWorld(activeWorld.id).catch(() => null);
      if (updatedWorld) setActiveWorld(updatedWorld);
      await loadWorlds(activeWorld.id);
      return created;
    } catch (err) {
      showToast(err instanceof Error ? err.message : '创建地图失败', 'error');
      throw err;
    }
  }

  // 地图删除
  async function handleDeleteMap(mapId: string) {
    if (!activeWorld) return;
    try {
      const freshWorld = await api.getWorld(activeWorld.id);
      await api.deleteMap(activeWorld.id, freshWorld.revision, mapId);
      const updatedWorld = await api.getWorld(activeWorld.id).catch(() => null);
      if (updatedWorld) setActiveWorld(updatedWorld);
      setMaps((prev) => prev.filter((m) => m.id !== mapId));
      setMapLayers((prev) => {
        const next = { ...prev };
        delete next[mapId];
        return next;
      });
      showToast('地图已成功删除', 'success');
      await loadWorlds(activeWorld.id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : '删除地图失败', 'error');
      throw err;
    }
  }

  // 图层创建
  async function handleCreateLayer(mapId: string, data: { name: string; kind: 'base' | 'overlay' | 'annotation'; opacity: number }): Promise<MapLayer | undefined> {
    if (!activeWorld) return;
    try {
      const created = await api.createMapLayer(activeWorld.id, mapId, activeWorld.revision, data);
      setMapLayers((prev) => ({
        ...prev,
        [mapId]: [...(prev[mapId] || []), created],
      }));
      showToast(`图层「${data.name}」已添加`, 'success');
      await loadWorlds(activeWorld.id);
      return created;
    } catch (err) {
      showToast(err instanceof Error ? err.message : '添加图层失败', 'error');
      throw err;
    }
  }

  // 图层显隐切换
  async function handleToggleLayerVisible(layer: MapLayer) {
    if (!activeWorld) return;
    try {
      await api.updateMapLayer(activeWorld.id, layer.mapId, layer.id, activeWorld.revision, {
        visible: !layer.visible,
      });
      showToast(`图层已${layer.visible ? '隐藏' : '显示'}`, 'info');
      await loadWorlds(activeWorld.id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : '切换图层状态失败', 'error');
    }
  }

  // 地图要素创建
  async function handleCreateFeature(mapId: string, data: { kind: 'marker' | 'polygon'; layerId?: string; entityId?: string; geometry: { type: string; coordinates: number[] | number[][][] } }) {
    if (!activeWorld) return;
    try {
      await api.createMapFeature(activeWorld.id, mapId, activeWorld.revision, data);
      showToast('地图要素标注成功', 'success');
      await loadWorlds(activeWorld.id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : '标注要素失败', 'error');
      throw err;
    }
  }

  // 地图要素删除
  async function handleDeleteMapFeature(mapId: string, featureId: string) {
    if (!activeWorld) return;
    try {
      await api.deleteMapFeature(activeWorld.id, activeWorld.revision, mapId, featureId);
      showToast('地标要素已移除', 'info');
      await loadWorlds(activeWorld.id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : '删除要素失败', 'error');
      throw err;
    }
  }

  // Canon 状态流转
  async function handleChangeCanonStatus(
    kind: 'entity' | 'event',
    itemId: string,
    status: CanonStatus
  ) {
    if (!activeWorld) return;
    try {
      await api.changeCanonStatus(activeWorld.id, activeWorld.revision, kind, itemId, status);
      if (kind === 'entity') {
        setEntities((prev) => prev.map((e) => (e.id === itemId ? { ...e, canonStatus: status } : e)));
      } else if (kind === 'event') {
        setEvents((prev) => prev.map((ev) => (ev.id === itemId ? { ...ev, canonStatus: status } : ev)));
      }
      showToast(`正典状态已流转为 ${status}`, 'success');
      await loadWorlds(activeWorld.id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : '流转 Canon 状态失败', 'error');
    }
  }

  // 构思提案
  async function handleCreateProposal(prompt: string) {
    if (!activeWorld) return;
    try {
      const p = await api.createProposal(activeWorld.id, activeWorld.revision, prompt);
      setProposal(p);
      showToast('辅助提案已生成，请在审查工作区复核变更', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : '生成提案失败', 'error');
    }
  }

  // 离线提案回流提交
  async function handleSubmitOfflineProposal(request: string, changes: ProposalChange[]) {
    if (!activeWorld) return;
    try {
      const p = await api.createProposal(activeWorld.id, activeWorld.revision, request, changes);
      setProposal(p);
      showToast('离线提案解析完成，已载入审查工作区', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : '提交回流提案失败', 'error');
      throw err;
    }
  }

  async function handleAcceptProposal(proposalId: string, changeIds: string[]) {
    if (!activeWorld) return;
    try {
      const updated = await api.acceptProposal(activeWorld.id, proposalId, changeIds);
      setProposal(updated);
      showToast(`已成功合并 ${changeIds.length} 项变更入库`, 'success');
      await loadWorlds(activeWorld.id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : '接受提案失败', 'error');
    }
  }

  async function handleCreateClaim(data: {
    predicateKey: string;
    value: string;
    claimKind: Claim['claimKind'];
    truthStatus: Claim['truthStatus'];
    subjectEntityId?: string;
    assertedByEntityId?: string;
  }) {
    if (!activeWorld) return;
    try {
      await api.createClaim(activeWorld.id, activeWorld.revision, data);
      showToast('主张已记录', 'success');
      await loadWorlds(activeWorld.id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : '记录主张失败', 'error');
      throw err;
    }
  }

  async function handleCreateBranch(data: {
    name: string;
    status?: TimelineBranch['status'];
    parentBranchId?: string;
    forkTick?: string;
  }) {
    if (!activeWorld) return;
    try {
      await api.createBranch(activeWorld.id, activeWorld.revision, data);
      showToast(`分支「${data.name}」已创建`, 'success');
      await loadWorlds(activeWorld.id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : '创建分支失败', 'error');
      throw err;
    }
  }

  async function handleCreateRule(data: { name: string; assert: Record<string, unknown>; message?: string }) {
    if (!activeWorld) return;
    try {
      await api.createRule(activeWorld.id, activeWorld.revision, data);
      showToast(`规则「${data.name}」已创建`, 'success');
      await loadWorlds(activeWorld.id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : '创建规则失败', 'error');
      throw err;
    }
  }

  async function handleCreateWork(title: string) {
    if (!activeWorld) return;
    try {
      await api.createWork(activeWorld.id, activeWorld.revision, { title });
      showToast(`作品「${title}」已创建`, 'success');
      await loadWorlds(activeWorld.id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : '创建作品失败', 'error');
      throw err;
    }
  }

  async function handleCreateChapter(workId: string, title: string) {
    if (!activeWorld) return;
    try {
      await api.createChapter(activeWorld.id, workId, activeWorld.revision, title);
      showToast(`章节「${title}」已创建`, 'success');
      await loadWorlds(activeWorld.id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : '创建章节失败', 'error');
      throw err;
    }
  }

  async function handleDeleteWork(workId: string) {
    if (!activeWorld) return;
    try {
      await api.deleteWork(activeWorld.id, workId, activeWorld.revision);
      showToast('作品已删除', 'info');
      await loadWorlds(activeWorld.id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : '删除作品失败', 'error');
      throw err;
    }
  }

  async function handleDeleteChapter(chapterId: string) {
    if (!activeWorld) return;
    try {
      await api.deleteChapter(activeWorld.id, chapterId, activeWorld.revision);
      showToast('章节已删除', 'info');
      await loadWorlds(activeWorld.id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : '删除章节失败', 'error');
      throw err;
    }
  }

  async function handleCreateScene(
    chapterId: string,
    data: { title: string; proseText: string; sceneTick?: string; povCharacterId?: string; locationEntityId?: string }
  ) {
    if (!activeWorld) return;
    try {
      await api.createScene(activeWorld.id, chapterId, activeWorld.revision, data);
      showToast(`场景「${data.title}」已创建`, 'success');
      await loadWorlds(activeWorld.id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : '创建场景失败', 'error');
      throw err;
    }
  }

  async function handleUpdateScene(
    sceneId: string,
    data: { title?: string; proseText?: string; sceneTick?: string; povCharacterId?: string | null; locationEntityId?: string | null }
  ) {
    if (!activeWorld) return;
    try {
      try {
        await api.updateScene(activeWorld.id, sceneId, activeWorld.revision, data);
      } catch (innerErr) {
        if (innerErr instanceof Error && innerErr.message.toLowerCase().includes('revision')) {
          const freshWorld = await api.getWorld(activeWorld.id);
          setActiveWorld(freshWorld);
          await api.updateScene(activeWorld.id, sceneId, freshWorld.revision, data);
        } else {
          throw innerErr;
        }
      }
      showToast('场景已更新', 'success');
      await loadWorlds(activeWorld.id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : '更新场景失败', 'error');
      throw err;
    }
  }

  async function handleDeleteScene(sceneId: string) {
    if (!activeWorld) return;
    try {
      await api.deleteScene(activeWorld.id, sceneId, activeWorld.revision);
      showToast('场景已删除', 'info');
      await loadWorlds(activeWorld.id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : '删除场景失败', 'error');
      throw err;
    }
  }

  async function handleRejectProposal(proposalId: string) {
    if (!activeWorld) return;
    try {
      const updated = await api.rejectProposal(activeWorld.id, proposalId);
      setProposal(updated);
      showToast('已拒绝该项提案', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : '拒绝提案失败', 'error');
    }
  }

  const isWorldDisabled = Boolean(activeWorld?.archivedAt);

  // 若处于只读正典维基展厅模式 (Showcase Mode)
  if (wikiShowcaseOpen && activeWorld) {
    return (
      <div className="app-container" style={{ display: 'block', height: '100vh', overflow: 'hidden' }}>
        <PublicWikiShowcase
          world={activeWorld}
          entities={entities}
          entityTypes={entityTypes}
          relations={relations}
          relationTypes={relationTypes}
          events={events}
          onExitShowcase={() => setWikiShowcaseOpen(false)}
          onNotify={(msg, type) => showToast(msg, type)}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </div>
    );
  }

  return (
    <div className="app-container">
      {/* 侧边导航栏 */}
      <Sidebar
        worlds={worlds}
        activeWorld={activeWorld}
        onSelectWorld={setActiveWorld}
        onCreateWorld={handleCreateWorld}
        currentTab={currentTab}
        onTabChange={setCurrentTab}
        onOpenTutorial={() => setTutorialOpen(true)}
        counts={{
          entities: entities.length,
          relations: relations.length,
          events: events.length,
          maps: maps.length,
          issues: issues.length,
        }}
        collapsed={sidebarCollapsed}
        onToggleCollapse={handleToggleSidebar}
      />

      {/* 主工作区视口 */}
      <div className="main-viewport">
        {/* 全局顶栏 */}
        <TopNavbar
          activeWorld={activeWorld}
          cursorTick={cursorTick}
          onUpdateCursor={handleUpdateCursor}
          onOpenSearch={() => setSearchOpen(true)}
          onToggleArchive={handleToggleArchive}
          onRefresh={() => (activeWorld ? loadWorlds(activeWorld.id) : loadWorlds())}
          onOpenImport={() => setImportModalOpen(true)}
          theme={theme}
          onToggleTheme={toggleTheme}
          onOpenWorldBibleExport={() => setWorldBibleExportOpen(true)}
          onOpenWikiShowcase={() => setWikiShowcaseOpen(true)}
          sidebarCollapsed={sidebarCollapsed}
          onToggleSidebar={handleToggleSidebar}
        />

        {/* 工作台内容主体 */}
        <main className="workbench-content">
          {loading ? (
            <div className="empty-state" style={{ minHeight: '300px' }}>
              <div className="empty-state-icon" style={{ opacity: 0.6 }}>
                <IconClock size={36} />
              </div>
              <div className="empty-state-title">正在加载世界设定与正典数据…</div>
            </div>
          ) : currentTab === 'settings' ? (
            <SettingsWorkspace
              world={activeWorld ?? undefined}
              onNotify={(msg, type) => showToast(msg, type)}
              onDeleteWorld={handleDeleteWorld}
              theme={theme}
              onThemeChange={handleSetTheme}
              onRestoreCheckpoint={async (newWorldId) => {
                await loadWorlds(newWorldId);
                setCurrentTab('overview');
              }}
            />
          ) : !activeWorld ? (

            <div className="empty-state" style={{ minHeight: '400px' }}>
              <div className="empty-state-icon" style={{ opacity: 0.6 }}>
                <IconWorldara size={42} />
              </div>
              <div className="empty-state-title">尚未选择或创建世界</div>
              <p className="empty-state-desc">请从左侧栏选择已有世界，或新建世界开始构建设定。</p>
            </div>
          ) : (
            <>
              {currentTab === 'overview' && (
                <WorldDashboard
                  world={activeWorld}
                  entities={entities}
                  relations={relations}
                  events={events}
                  maps={maps}
                  issues={issues}
                  workCount={works.length}
                  onNavigate={setCurrentTab}
                  onOpenCreateEntity={() => setQuickCreateEntityOpen(true)}
                  onOpenCreateEvent={() => setCurrentTab('timeline')}
                  onOpenTutorial={() => setTutorialOpen(true)}
                />
              )}

              {currentTab === 'entities' && (
                <EntityWorkspace
                  world={activeWorld}
                  entities={entities}
                  entityTypes={entityTypes}
                  relations={relations}
                  relationTypes={relationTypes}
                  events={events}
                  onCreateEntity={handleCreateEntity}
                  onUpdateEntityDocument={handleUpdateEntityDocument}
                  onUpdateEntity={handleUpdateEntity}
                  onDeleteEntity={handleDeleteEntity}
                  onChangeCanonStatus={(id, st) => handleChangeCanonStatus('entity', id, st)}
                  onRefresh={async () => { if (activeWorld) await loadWorlds(activeWorld.id); }}
                  disabled={isWorldDisabled}
                  selectedEntityId={selectedEntityId}
                  onSelectEntity={handleSelectEntity}
                />
              )}

              {currentTab === 'graph' && (
                <GraphWorkspace
                  world={activeWorld}
                  entities={entities}
                  relations={relations}
                  relationTypes={relationTypes}
                  entityTypes={entityTypes}
                  onCreateRelation={handleCreateRelation}
                  onSelectEntity={handleSelectEntity}
                  disabled={isWorldDisabled}
                />
              )}

              {currentTab === 'timeline' && (
                <TimelineWorkspace
                  world={activeWorld}
                  worldId={activeWorld.id}
                  worldRevision={activeWorld.revision}
                  currentTick={cursorTick}
                  events={events}
                  allEntities={entities}
                  onCreateEvent={handleCreateEvent}
                  onChangeCanonStatus={(id, st) => handleChangeCanonStatus('event', id, st)}
                  disabled={isWorldDisabled}
                  branches={branches}
                  activeBranchId={activeBranchId}
                  onSelectBranch={setActiveBranchId}
                  onCreateBranch={handleCreateBranch}
                  onRefreshWorld={async () => { if (activeWorld) await loadWorlds(activeWorld.id); }}
                />
              )}

              {currentTab === 'map' && (
                <MapWorkspace
                  world={activeWorld}
                  worldId={activeWorld.id}
                  maps={maps}
                  mapLayers={mapLayers}
                  entities={entities}
                  onCreateMap={handleCreateMap}
                  onDeleteMap={handleDeleteMap}
                  onCreateLayer={handleCreateLayer}
                  onToggleLayerVisible={handleToggleLayerVisible}
                  onCreateFeature={handleCreateFeature}
                  onDeleteFeature={handleDeleteMapFeature}
                  onSelectEntity={handleSelectEntity}
                  cursorTick={cursorTick}
                  disabled={isWorldDisabled}
                />
              )}

              {currentTab === 'canon' && (
                <CanonWorkspace
                  issues={issues}
                  entities={entities}
                  onChangeCanonStatus={(id, st) => handleChangeCanonStatus('entity', id, st)}
                  onRefreshValidation={() => loadWorldData(activeWorld)}
                  disabled={isWorldDisabled}
                />
              )}

              {currentTab === 'ai' && (
                <ProposalWorkspace
                  world={activeWorld}
                  entities={entities}
                  relations={relations}
                  relationTypes={relationTypes}
                  cursorTick={cursorTick}
                  proposal={proposal}
                  onCreateProposal={handleCreateProposal}
                  onSubmitOfflineProposal={handleSubmitOfflineProposal}
                  onAcceptProposal={handleAcceptProposal}
                  onRejectProposal={handleRejectProposal}
                  disabled={isWorldDisabled}
                />
              )}

              {currentTab === 'knowledge' && (
                <KnowledgeWorkspace
                  world={activeWorld}
                  claims={claims}
                  branches={branches}
                  entities={entities}
                  onCreateClaim={handleCreateClaim}
                  onCreateBranch={handleCreateBranch}
                  disabled={isWorldDisabled}
                />
              )}

              {currentTab === 'manuscript' && (
                <ManuscriptWorkspace
                  world={activeWorld}
                  works={works}
                  entities={entities}
                  entityTypes={entityTypes}
                  onSelectEntity={handleSelectEntity}
                  onCreateWork={handleCreateWork}
                  onDeleteWork={handleDeleteWork}
                  onCreateChapter={handleCreateChapter}
                  onDeleteChapter={handleDeleteChapter}
                  onCreateScene={handleCreateScene}
                  onUpdateScene={handleUpdateScene}
                  onDeleteScene={handleDeleteScene}
                  disabled={isWorldDisabled}
                />
              )}

              {currentTab === 'schema' && (
                <SchemaWorkspace
                  world={activeWorld}
                  entityTypes={entityTypes}
                  relationTypes={relationTypes}
                  rules={rules}
                  onCreateEntityType={handleCreateEntityType}
                  onCreateRelationType={handleCreateRelationType}
                  onCreateRule={handleCreateRule}
                  disabled={isWorldDisabled}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* 全局 Command-K 搜索模态框 */}
      {activeWorld && (
        <GlobalSearchModal
          isOpen={searchOpen}
          onClose={() => setSearchOpen(false)}
          worldId={activeWorld.id}
          onSelectResult={(res: SearchResult) => {
            if (res.kind === 'entity') {
              handleSelectEntity(res.id);
            } else if (res.kind === 'event') {
              setCurrentTab('timeline');
            }
          }}
        />
      )}

      {/* 快捷录入实体模态框 */}
      {activeWorld && (
        <CreateEntityModal
          world={activeWorld}
          isOpen={quickCreateEntityOpen}
          onClose={() => setQuickCreateEntityOpen(false)}
          entityTypes={entityTypes}
          allEntities={entities}
          onSubmit={handleCreateEntity}
          disabled={isWorldDisabled}
        />
      )}

      {/* 创作指引与使用教程模态框 */}
      <TutorialModal
        isOpen={tutorialOpen}
        onClose={() => setTutorialOpen(false)}
        onNavigate={(tab) => setCurrentTab(tab)}
      />

      {/* 导入世界数据包模态框 */}
      <ImportWorldModal
        isOpen={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        onSuccess={async (newWorld) => {
          showToast(`成功导入世界「${newWorld.name}」`, 'success');
          await loadWorlds(newWorld.id);
        }}
      />

      {/* 精装正典设定集出版导出模态框 */}
      {activeWorld && (
        <WorldBibleExportModal
          isOpen={worldBibleExportOpen}
          onClose={() => setWorldBibleExportOpen(false)}
          world={activeWorld}
          entities={entities}
          entityTypes={entityTypes}
          relations={relations}
          relationTypes={relationTypes}
          events={events}
          works={works}
          onNotify={(msg, type) => showToast(msg, type)}
        />
      )}

      {/* 浮动提示容器 */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>

  );
}
