import React, { useEffect, useState, useMemo } from 'react';
import type { Chapter, ContinuityReview, Entity, EntityType, Plotline, Scene, Work, World } from '../../lib/types';
import { api } from '../../lib/api';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { IconBook, IconPlus, IconSearch, IconCopy, IconExternalLink } from '../ui/Icons';
import { WikiLinkEditor, WikiLinkViewer } from '../ui/WikiLinkEditor';
import { ForeshadowingTracker } from './ForeshadowingTracker';
import { CharacterPresenceMatrix } from './CharacterPresenceMatrix';
import { formatEntityTypeLabel } from '../../lib/entityTypes';

interface ManuscriptWorkspaceProps {
  world: World;
  works: Work[];
  entities: Entity[];
  entityTypes?: EntityType[] | undefined;
  onSelectEntity?: ((entityId: string) => void) | undefined;
  onCreateWork: (title: string) => Promise<void>;
  onDeleteWork?: (workId: string) => Promise<void>;
  onCreateChapter: (workId: string, title: string) => Promise<void>;
  onDeleteChapter?: (chapterId: string) => Promise<void>;
  onCreateScene: (chapterId: string, data: { title: string; proseText: string; sceneTick?: string; povCharacterId?: string; locationEntityId?: string }) => Promise<void>;
  onUpdateScene?: (sceneId: string, data: { title?: string; proseText?: string; sceneTick?: string; povCharacterId?: string | null; locationEntityId?: string | null }) => Promise<void>;
  onDeleteScene?: (sceneId: string) => Promise<void>;
  disabled?: boolean | undefined;
}

export function ManuscriptWorkspace({
  world,
  works,
  entities,
  entityTypes = [],
  onSelectEntity,
  onCreateWork,
  onDeleteWork,
  onCreateChapter,
  onDeleteChapter,
  onCreateScene,
  onUpdateScene,
  onDeleteScene,
  disabled,
}: ManuscriptWorkspaceProps) {
  const [selectedWorkId, setSelectedWorkId] = useState(works[0]?.id ?? '');
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [selectedChapterId, setSelectedChapterId] = useState('');
  const [scenes, setScenes] = useState<Scene[]>([]);
  const [reviewsBySceneId, setReviewsBySceneId] = useState<Record<string, { loading?: boolean; result?: ContinuityReview }>>({});
  const [workOpen, setWorkOpen] = useState(false);
  const [chapterOpen, setChapterOpen] = useState(false);
  const [sceneOpen, setSceneOpen] = useState(false);
  const [workTitle, setWorkTitle] = useState('');
  const [chapterTitle, setChapterTitle] = useState('');

  // 设定速查侧栏
  const [showCodexSidebar, setShowCodexSidebar] = useState(false);
  const [codexSearch, setCodexSearch] = useState('');

  const filteredCodexEntities = useMemo(() => {
    if (!codexSearch.trim()) return entities;
    const q = codexSearch.toLowerCase().trim();
    return entities.filter(
      (e) => e.name.toLowerCase().includes(q) || e.subtitle?.toLowerCase().includes(q)
    );
  }, [entities, codexSearch]);
  const [sceneTitle, setSceneTitle] = useState('');
  const [proseText, setProseText] = useState('');
  const [povCharacterId, setPovCharacterId] = useState('');
  const [sceneTick, setSceneTick] = useState(String(world.currentTick));
  const [locationEntityId, setLocationEntityId] = useState('');
  const [saving, setSaving] = useState(false);

  // 场景编辑状态
  const [editingScene, setEditingScene] = useState<Scene | null>(null);
  const [editSceneTitle, setEditSceneTitle] = useState('');
  const [editProseText, setEditProseText] = useState('');
  const [editSceneTick, setEditSceneTick] = useState('');
  const [editPovCharacterId, setEditPovCharacterId] = useState('');
  const [editLocationEntityId, setEditLocationEntityId] = useState('');
  const [editSceneOpen, setEditSceneOpen] = useState(false);

  // 本地草稿自动防抖暂存
  useEffect(() => {
    if (!editingScene || !editSceneOpen) return;
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(`draft:scene:${editingScene.id}`, editProseText);
      } catch {
        // ignore storage errors
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [editingScene, editSceneOpen, editProseText]);

  // 叙事工作区子选项卡
  type NarrativeTab = 'writing' | 'foreshadowing' | 'presence';
  const [activeTab, setActiveTab] = useState<NarrativeTab>('writing');
  const [allWorkScenes, setAllWorkScenes] = useState<Scene[]>([]);
  const [plotlines, setPlotlines] = useState<Plotline[]>([]);

  useEffect(() => {
    if (!selectedWorkId && works[0]) setSelectedWorkId(works[0].id);
  }, [works, selectedWorkId]);

  // 加载剧情线
  useEffect(() => {
    void api.listPlotlines(world.id).then(setPlotlines).catch(() => setPlotlines([]));
  }, [world.id, world.revision]);

  useEffect(() => {
    if (!selectedWorkId) {
      setChapters([]);
      setScenes([]);
      setAllWorkScenes([]);
      return;
    }
    let isMounted = true;
    void api.listChapters(world.id, selectedWorkId).then(async (list) => {
      if (!isMounted) return;
      setChapters(list);
      setSelectedChapterId((current) => current && list.some((chapter) => chapter.id === current) ? current : (list[0]?.id ?? ''));

      // 聚合作品全部场景
      try {
        const sceneArrays = await Promise.all(
          list.map((ch) => api.listScenes(world.id, ch.id).catch(() => []))
        );
        if (isMounted) setAllWorkScenes(sceneArrays.flat());
      } catch {
        // ignore
      }
    }).catch(() => {
      if (isMounted) {
        setChapters([]);
        setAllWorkScenes([]);
      }
    });

    return () => {
      isMounted = false;
    };
  }, [world.id, selectedWorkId, world.revision]);

  useEffect(() => {
    if (!selectedChapterId) {
      setScenes([]);
      return;
    }
    void api.listScenes(world.id, selectedChapterId).then(setScenes).catch(() => setScenes([]));
  }, [world.id, selectedChapterId, world.revision]);

  const handleNavigateToScene = (targetSceneId: string) => {
    const target = allWorkScenes.find((s) => s.id === targetSceneId) || scenes.find((s) => s.id === targetSceneId);
    if (target) {
      setSelectedChapterId(target.chapterId);
      setActiveTab('writing');
    }
  };

  async function submitWork(e: React.FormEvent) {
    e.preventDefault();
    if (!workTitle.trim()) return;
    setSaving(true);
    try {
      await onCreateWork(workTitle.trim());
      setWorkTitle('');
      setWorkOpen(false);
    } finally {
      setSaving(false);
    }
  }

  async function submitChapter(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedWorkId || !chapterTitle.trim()) return;
    setSaving(true);
    try {
      await onCreateChapter(selectedWorkId, chapterTitle.trim());
      setChapterTitle('');
      setChapterOpen(false);
    } finally {
      setSaving(false);
    }
  }

  async function submitScene(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedChapterId || !sceneTitle.trim()) return;
    setSaving(true);
    try {
      await onCreateScene(selectedChapterId, {
        title: sceneTitle.trim(),
        proseText,
        ...(sceneTick.trim() ? { sceneTick: sceneTick.trim() } : {}),
        ...(povCharacterId ? { povCharacterId } : {}),
        ...(locationEntityId ? { locationEntityId } : {}),
      });
      setSceneTitle('');
      setProseText('');
      setPovCharacterId('');
      setLocationEntityId('');
      setSceneTick(String(world.currentTick));
      setSceneOpen(false);
      if (selectedChapterId) {
        const list = await api.listScenes(world.id, selectedChapterId);
        setScenes(list);
      }
    } finally {
      setSaving(false);
    }
  }

  async function submitEditScene(e: React.FormEvent) {
    e.preventDefault();
    if (!editingScene || !editSceneTitle.trim()) return;
    setSaving(true);
    try {
      const data = {
        title: editSceneTitle.trim(),
        proseText: editProseText,
        ...(editSceneTick.trim() ? { sceneTick: editSceneTick.trim() } : {}),
        povCharacterId: editPovCharacterId || null,
        locationEntityId: editLocationEntityId || null,
      };
      if (onUpdateScene) {
        await onUpdateScene(editingScene.id, data);
      } else {
        await api.updateScene(world.id, editingScene.id, world.revision, data);
      }
      try {
        localStorage.removeItem(`draft:scene:${editingScene.id}`);
      } catch {
        // ignore
      }
      setEditSceneOpen(false);
      setEditingScene(null);
      if (selectedChapterId) {
        const list = await api.listScenes(world.id, selectedChapterId);
        setScenes(list);
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteSceneClick(scene: Scene) {
    if (!confirm(`确定要删除场景「${scene.title || '未命名场景'}」吗？此操作无法撤销。`)) return;
    try {
      if (onDeleteScene) {
        await onDeleteScene(scene.id);
      } else {
        await api.deleteScene(world.id, scene.id, world.revision);
      }
      if (selectedChapterId) {
        const list = await api.listScenes(world.id, selectedChapterId);
        setScenes(list);
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : '删除场景失败');
    }
  }

  async function handleDeleteChapterClick(chapter: Chapter) {
    if (!confirm(`确定要删除章节「${chapter.title}」及其下所有场景吗？`)) return;
    try {
      if (onDeleteChapter) {
        await onDeleteChapter(chapter.id);
      } else {
        await api.deleteChapter(world.id, chapter.id, world.revision);
      }
      if (selectedWorkId) {
        const list = await api.listChapters(world.id, selectedWorkId);
        setChapters(list);
        setSelectedChapterId(list[0]?.id ?? '');
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : '删除章节失败');
    }
  }

  async function handleDeleteWorkClick(work: Work) {
    if (!confirm(`确定要删除作品「${work.title}」及其所有章节与场景吗？`)) return;
    try {
      if (onDeleteWork) {
        await onDeleteWork(work.id);
      } else {
        await api.deleteWork(world.id, work.id, world.revision);
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : '删除作品失败');
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div className="panel-card" style={{ padding: '12px 18px', marginBottom: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px' }}>
          {/* 左侧：固定标题 + 物理位置绝对防抖的主 Tab 切换器 */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', minWidth: 0, flexShrink: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
              <IconBook size={18} style={{ color: 'var(--accent)' }} />
              <h2 style={{ fontSize: '15px', fontWeight: 600, whiteSpace: 'nowrap', margin: 0 }}>手稿工坊</h2>
            </div>

            {/* 子选项卡切换：紧贴左侧标题，物理坐标恒定，彻底避免右侧按钮增减导致的抖动 */}
            <div style={{ display: 'flex', gap: '4px', background: 'var(--surface-secondary)', padding: '3px', borderRadius: '8px', border: '1px solid var(--border-subtle)', flexShrink: 0 }}>
              <button
                type="button"
                onClick={() => setActiveTab('writing')}
                className={`btn btn-sm ${activeTab === 'writing' ? 'btn-secondary' : 'btn-ghost'}`}
                style={{ fontSize: '12px', padding: '3px 12px', height: '26px' }}
              >
                正文编辑
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('foreshadowing')}
                className={`btn btn-sm ${activeTab === 'foreshadowing' ? 'btn-secondary' : 'btn-ghost'}`}
                style={{ fontSize: '12px', padding: '3px 12px', height: '26px' }}
              >
                伏笔追踪
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('presence')}
                className={`btn btn-sm ${activeTab === 'presence' ? 'btn-secondary' : 'btn-ghost'}`}
                style={{ fontSize: '12px', padding: '3px 12px', height: '26px' }}
              >
                角色出场分布
              </button>
            </div>
          </div>

          {/* 右侧：上下文操作区 */}
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexShrink: 0 }}>
            {activeTab === 'writing' && (
              <>
                <Button
                  variant={showCodexSidebar ? 'gold' : 'secondary'}
                  size="sm"
                  onClick={() => setShowCodexSidebar(!showCodexSidebar)}
                >
                  <IconBook size={13} />
                  <span>{showCodexSidebar ? '收起设定速查' : '世界设定速查'}</span>
                </Button>
                <Button variant="secondary" size="sm" onClick={() => setWorkOpen(true)} disabled={disabled} icon={<IconPlus size={13} />}>作品</Button>
                <Button variant="secondary" size="sm" onClick={() => setChapterOpen(true)} disabled={disabled || !selectedWorkId} icon={<IconPlus size={13} />}>章节</Button>
                <Button variant="gold" size="sm" onClick={() => setSceneOpen(true)} disabled={disabled || !selectedChapterId} icon={<IconPlus size={13} />}>场景</Button>
              </>
            )}

            {activeTab !== 'writing' && works.length > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>当前作品:</span>
                <select
                  value={selectedWorkId}
                  onChange={(e) => setSelectedWorkId(e.target.value)}
                  className="input"
                  style={{ height: '30px', fontSize: '12px', padding: '0 8px', minWidth: '130px' }}
                >
                  {works.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.title}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>

        {/* 底部副标题提示 */}
        <p style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginTop: '6px', marginBottom: 0 }}>
          {activeTab === 'writing'
            ? '支持输入 [[ 或 @ 引用世界实体；右侧支持快速检索世界设定资料。'
            : activeTab === 'foreshadowing'
            ? '跟踪线索铺垫与回收节点，检查未闭环伏笔与连续性问题。'
            : '统计各场景角色出场频次与 POV 视点分布，检测跨场景时空连续性。'}
        </p>
      </div>

      {activeTab === 'writing' ? (
        works.length === 0 ? (
          <div className="empty-state">
          <div className="empty-state-title">还没有作品</div>
          <p className="empty-state-desc">先创建一部小说、剧本或战役，再往里面写章节和场景。</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: showCodexSidebar ? '200px 200px 1fr 280px' : '220px 220px 1fr', gap: '12px' }}>
          <div className="panel-card" style={{ marginBottom: 0, padding: '12px' }}>
            <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-tertiary)', textTransform: 'uppercase', marginBottom: '8px' }}>
              作品列表
            </div>
            {works.map((work) => (
              <div key={work.id} style={{ display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '6px' }}>
                <button
                  className={`btn btn-sm ${selectedWorkId === work.id ? 'btn-secondary' : 'btn-ghost'}`}
                  style={{ flex: 1, justifyContent: 'flex-start', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                  onClick={() => setSelectedWorkId(work.id)}
                >
                  {work.title}
                </button>
                {selectedWorkId === work.id && (
                  <button
                    className="btn btn-ghost btn-sm"
                    style={{ padding: '4px 6px', color: 'var(--color-danger, #ef4444)', fontSize: '12px' }}
                    title="删除作品"
                    disabled={disabled}
                    onClick={() => handleDeleteWorkClick(work)}
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
          </div>
          <div className="panel-card" style={{ marginBottom: 0, padding: '12px' }}>
            <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-tertiary)', textTransform: 'uppercase', marginBottom: '8px' }}>
              章节列表
            </div>
            {chapters.length === 0 ? (
              <div style={{ fontSize: '12px', color: 'var(--text-tertiary)', padding: '6px 0' }}>无章节</div>
            ) : (
              chapters.map((chapter) => (
                <div key={chapter.id} style={{ display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '6px' }}>
                  <button
                    className={`btn btn-sm ${selectedChapterId === chapter.id ? 'btn-secondary' : 'btn-ghost'}`}
                    style={{ flex: 1, justifyContent: 'flex-start', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                    onClick={() => setSelectedChapterId(chapter.id)}
                  >
                    {chapter.title}
                  </button>
                  {selectedChapterId === chapter.id && (
                    <button
                      className="btn btn-ghost btn-sm"
                      style={{ padding: '4px 6px', color: 'var(--color-danger, #ef4444)', fontSize: '12px' }}
                      title="删除章节"
                      disabled={disabled}
                      onClick={() => handleDeleteChapterClick(chapter)}
                    >
                      ×
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {scenes.length === 0 ? (
              <div className="panel-card" style={{ padding: '24px', textAlign: 'center', color: 'var(--text-tertiary)', fontSize: '13px' }}>
                当前章节暂无场景，点击右上角「+ 场景」开始撰写。
              </div>
            ) : (
              scenes.map((scene) => {
                const sceneReview = reviewsBySceneId[scene.id];
                const povEntity = entities.find((e) => e.id === scene.povCharacterId);
                const locEntity = entities.find((e) => e.id === scene.locationEntityId);
                return (
                  <div key={scene.id} className="panel-card" style={{ marginBottom: 0, padding: '14px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                      <strong style={{ fontSize: '14px' }}>{scene.title || '未命名场景'}</strong>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Badge>{scene.status}</Badge>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginTop: '6px', fontSize: '11px', color: 'var(--text-tertiary)' }}>
                      <span>时间: <strong style={{ color: 'var(--canon-gold)' }}>Tick {scene.sceneTick ?? '未设定'}</strong></span>
                      {povEntity && (
                        <span>POV: <strong style={{ color: 'var(--text-secondary)' }}>{povEntity.name}</strong></span>
                      )}
                      {locEntity && (
                        <span>地点: <strong style={{ color: 'var(--text-secondary)' }}>{locEntity.name}</strong></span>
                      )}
                    </div>

                    <div style={{ marginTop: '8px' }}>
                      <WikiLinkViewer
                        text={scene.proseText || '（空正文）'}
                        entities={entities}
                        entityTypes={entityTypes}
                        onSelectEntity={onSelectEntity}
                      />
                    </div>

                    <div style={{ display: 'flex', gap: '8px', marginTop: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
                      <Button
                        size="sm"
                        variant="secondary"
                        loading={Boolean(sceneReview?.loading)}
                        disabled={Boolean(disabled)}
                        onClick={async () => {
                          setReviewsBySceneId((prev) => ({ ...prev, [scene.id]: { loading: true } }));
                          try {
                            const result = await api.reviewSceneContinuity(world.id, scene.id);
                            setReviewsBySceneId((prev) => ({ ...prev, [scene.id]: { loading: false, result } }));
                          } catch {
                            setReviewsBySceneId((prev) => ({ ...prev, [scene.id]: { loading: false } }));
                          }
                        }}
                      >
                        连续性审查
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={Boolean(disabled)}
                        onClick={() => {
                          const draftKey = `draft:scene:${scene.id}`;
                          let textToUse = scene.proseText || '';
                          try {
                            const localDraft = localStorage.getItem(draftKey);
                            if (localDraft && localDraft !== textToUse) {
                              if (confirm(`检测到该场景在本地有未保存的草稿（${localDraft.length} 字），是否恢复？\n\n点击“确定”恢复草稿，点击“取消”丢弃草稿。`)) {
                                textToUse = localDraft;
                              } else {
                                localStorage.removeItem(draftKey);
                              }
                            }
                          } catch {
                            // ignore storage errors
                          }
                          setEditingScene(scene);
                          setEditSceneTitle(scene.title || '');
                          setEditProseText(textToUse);
                          setEditSceneTick(scene.sceneTick !== undefined && scene.sceneTick !== null ? String(scene.sceneTick) : String(world.currentTick));
                          setEditPovCharacterId(scene.povCharacterId || '');
                          setEditLocationEntityId(scene.locationEntityId || '');
                          setEditSceneOpen(true);
                        }}
                      >
                        编辑场景
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        style={{ color: 'var(--color-danger, #ef4444)' }}
                        disabled={Boolean(disabled)}
                        onClick={() => handleDeleteSceneClick(scene)}
                      >
                        删除
                      </Button>
                    </div>

                    {sceneReview?.result && (
                      <div style={{ marginTop: '10px', padding: '10px', background: 'var(--bg-surface-elevated)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px' }}>
                          <strong>审查结果：</strong>
                          <span style={{ color: sceneReview.result.pass ? 'var(--color-success, #10b981)' : 'var(--color-danger, #ef4444)', fontWeight: 600 }}>
                            {sceneReview.result.pass ? '通过' : '存在冲突'}
                          </span>
                        </div>
                        {sceneReview.result.issues.length === 0 ? (
                          <div style={{ fontSize: '12px', color: 'var(--text-tertiary)', marginTop: '4px' }}>未发现连续性问题</div>
                        ) : (
                          sceneReview.result.issues.map((issue, index) => (
                            <div key={`${issue.code}-${index}`} style={{ fontSize: '12px', marginTop: '6px', color: issue.severity === 'error' ? 'var(--color-danger, #ef4444)' : 'var(--text-secondary)' }}>
                              <span style={{ fontWeight: 600, textTransform: 'uppercase', marginRight: '4px' }}>[{issue.severity}]</span>
                              {issue.message}
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* 第四列：世界设定速查侧栏 */}
          {showCodexSidebar && (
            <div
              className="panel-card"
              style={{
                marginBottom: 0,
                padding: '12px',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                maxHeight: 'calc(100vh - 160px)',
                overflowY: 'auto',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-tertiary)', textTransform: 'uppercase' }}>
                  设定速查手册
                </div>
                <Badge variant="canon" size="sm">{entities.length} 项设定</Badge>
              </div>

              <div style={{ position: 'relative' }}>
                <input
                  type="text"
                  placeholder="搜索人物、地名、设定..."
                  value={codexSearch}
                  onChange={(e) => setCodexSearch(e.target.value)}
                  style={{ width: '100%', fontSize: '12px', padding: '6px 10px' }}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', overflowY: 'auto' }}>
                {filteredCodexEntities.length === 0 ? (
                  <div style={{ fontSize: '12px', color: 'var(--text-tertiary)', textAlign: 'center', padding: '16px 0' }}>
                    未找到匹配实体
                  </div>
                ) : (
                  filteredCodexEntities.slice(0, 40).map((ent) => {
                    const type = entityTypes.find((t) => t.id === ent.typeId);
                    return (
                      <div
                        key={ent.id}
                        style={{
                          padding: '8px',
                          borderRadius: 'var(--radius-sm, 6px)',
                          border: '1px solid var(--border-subtle)',
                          background: 'var(--bg-surface)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '4px',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <strong style={{ fontSize: '12px', color: 'var(--text-primary)' }}>{ent.name}</strong>
                          <Badge variant={ent.canonStatus === 'canon' ? 'canon' : 'neutral'} size="sm">
                            {type ? formatEntityTypeLabel(type) : ent.canonStatus}
                          </Badge>
                        </div>
                        {ent.subtitle && (
                          <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{ent.subtitle}</span>
                        )}
                        <div style={{ display: 'flex', gap: '6px', marginTop: '4px' }}>
                          {onSelectEntity && (
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              style={{ fontSize: '10px', padding: '1px 6px', height: '20px' }}
                              onClick={() => onSelectEntity(ent.id)}
                            >
                              <IconExternalLink size={10} />
                              <span>档案</span>
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            style={{ fontSize: '10px', padding: '1px 6px', height: '20px' }}
                            onClick={() => {
                              navigator.clipboard.writeText(`[[${ent.name}]]`);
                              alert(`已复制词条 [[${ent.name}]] 到剪贴板`);
                            }}
                          >
                            <IconCopy size={10} />
                            <span>复制引用</span>
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      )
    ) : activeTab === 'foreshadowing' ? (
        <ForeshadowingTracker
          world={world}
          scenes={allWorkScenes.length > 0 ? allWorkScenes : scenes}
          entities={entities}
          plotlines={plotlines}
          onSelectEntity={onSelectEntity}
          onNavigateToScene={handleNavigateToScene}
        />
      ) : (
        <CharacterPresenceMatrix
          world={world}
          chapters={chapters}
          scenes={allWorkScenes.length > 0 ? allWorkScenes : scenes}
          entities={entities}
          entityTypes={entityTypes}
          onSelectEntity={onSelectEntity}
          onSelectScene={handleNavigateToScene}
        />
      )}

      <Modal isOpen={workOpen} onClose={() => setWorkOpen(false)} title="新建作品">
        <form onSubmit={submitWork} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <input className="input" placeholder="作品标题" value={workTitle} onChange={(e) => setWorkTitle(e.target.value)} />
          <Button type="submit" variant="gold" loading={saving} disabled={disabled}>创建</Button>
        </form>
      </Modal>
      <Modal isOpen={chapterOpen} onClose={() => setChapterOpen(false)} title="新建章节">
        <form onSubmit={submitChapter} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <input className="input" placeholder="章节标题" value={chapterTitle} onChange={(e) => setChapterTitle(e.target.value)} />
          <Button type="submit" variant="gold" loading={saving} disabled={disabled}>创建</Button>
        </form>
      </Modal>
      <Modal isOpen={sceneOpen} onClose={() => setSceneOpen(false)} title="新建场景">
        <form onSubmit={submitScene} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <label style={{ fontSize: '12px', fontWeight: 600 }}>场景标题 *</label>
            <input className="input" placeholder="场景标题" value={sceneTitle} onChange={(e) => setSceneTitle(e.target.value)} required />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <label style={{ fontSize: '12px', fontWeight: 600 }}>发生时间 (Tick)</label>
              <input className="input" placeholder="例如 100" value={sceneTick} onChange={(e) => setSceneTick(e.target.value)} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <label style={{ fontSize: '12px', fontWeight: 600 }}>POV 视角角色</label>
              <select className="input" value={povCharacterId} onChange={(e) => setPovCharacterId(e.target.value)}>
                <option value="">（未指定）</option>
                {entities.map((entity) => <option key={entity.id} value={entity.id}>{entity.name}</option>)}
              </select>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <label style={{ fontSize: '12px', fontWeight: 600 }}>发生地点实体</label>
              <select className="input" value={locationEntityId} onChange={(e) => setLocationEntityId(e.target.value)}>
                <option value="">（未指定）</option>
                {entities.map((entity) => <option key={entity.id} value={entity.id}>{entity.name}</option>)}
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <label style={{ fontSize: '12px', fontWeight: 600 }}>正文内容</label>
            <WikiLinkEditor
              value={proseText}
              onChange={setProseText}
              placeholder="正文内容（输入 [[ 或 @ 唤起世界设定联想）..."
              entities={entities}
              entityTypes={entityTypes}
              onSelectEntity={onSelectEntity}
              minHeight="180px"
              disabled={disabled}
            />
          </div>

          <Button type="submit" variant="gold" loading={saving} disabled={disabled || !sceneTitle.trim()}>创建场景</Button>
        </form>
      </Modal>

      <Modal isOpen={editSceneOpen} onClose={() => setEditSceneOpen(false)} title="编辑场景">
        <form onSubmit={submitEditScene} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <label style={{ fontSize: '12px', fontWeight: 600 }}>场景标题 *</label>
            <input className="input" placeholder="场景标题" value={editSceneTitle} onChange={(e) => setEditSceneTitle(e.target.value)} required />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <label style={{ fontSize: '12px', fontWeight: 600 }}>发生时间 (Tick)</label>
              <input className="input" placeholder="例如 100" value={editSceneTick} onChange={(e) => setEditSceneTick(e.target.value)} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <label style={{ fontSize: '12px', fontWeight: 600 }}>POV 视角角色</label>
              <select className="input" value={editPovCharacterId} onChange={(e) => setEditPovCharacterId(e.target.value)}>
                <option value="">（未指定）</option>
                {entities.map((entity) => <option key={entity.id} value={entity.id}>{entity.name}</option>)}
              </select>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <label style={{ fontSize: '12px', fontWeight: 600 }}>发生地点实体</label>
              <select className="input" value={editLocationEntityId} onChange={(e) => setEditLocationEntityId(e.target.value)}>
                <option value="">（未指定）</option>
                {entities.map((entity) => <option key={entity.id} value={entity.id}>{entity.name}</option>)}
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <label style={{ fontSize: '12px', fontWeight: 600 }}>正文内容</label>
            <WikiLinkEditor
              value={editProseText}
              onChange={setEditProseText}
              placeholder="正文内容（输入 [[ 或 @ 唤起世界设定联想）..."
              entities={entities}
              entityTypes={entityTypes}
              onSelectEntity={onSelectEntity}
              minHeight="220px"
              disabled={disabled}
            />
          </div>

          <Button type="submit" variant="gold" loading={saving} disabled={disabled || !editSceneTitle.trim()}>保存修改</Button>
        </form>
      </Modal>
    </div>
  );
}
