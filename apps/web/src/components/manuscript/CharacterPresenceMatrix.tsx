import React, { useMemo, useState } from 'react';
import type { Chapter, ContinuityReview, Entity, EntityType, Scene, World } from '../../lib/types';
import { api } from '../../lib/api';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { IconSearch, IconUsers } from '../ui/Icons';


interface CharacterPresenceMatrixProps {
  world: World;
  chapters: Chapter[];
  scenes: Scene[];
  entities: Entity[];
  entityTypes?: EntityType[];
  onSelectEntity?: ((entityId: string) => void) | undefined;
  onSelectScene?: ((sceneId: string) => void) | undefined;
}

type SortBy = 'presence' | 'pov' | 'name';

export function CharacterPresenceMatrix({
  world,
  chapters,
  scenes,
  entities,
  entityTypes = [],
  onSelectEntity,
  onSelectScene,
}: CharacterPresenceMatrixProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortBy>('presence');
  const [filterOnlyActive, setFilterOnlyActive] = useState(true);
  const [selectedSceneForReview, setSelectedSceneForReview] = useState<Scene | null>(null);
  const [reviewing, setReviewing] = useState(false);
  const [reviewResult, setReviewResult] = useState<ContinuityReview | null>(null);
  const [reviewsCache, setReviewsCache] = useState<Record<string, ContinuityReview>>({});

  // 映射字典
  const entityMap = useMemo(() => {
    const map = new Map<string, Entity>();
    entities.forEach((e) => map.set(e.id, e));
    return map;
  }, [entities]);

  const chapterMap = useMemo(() => {
    const map = new Map<string, Chapter>();
    chapters.forEach((c) => map.set(c.id, c));
    return map;
  }, [chapters]);

  // 场景按章节与场景序号排序
  const sortedScenes = useMemo(() => {
    const list = [...scenes];
    return list.sort((a, b) => {
      const chA = chapterMap.get(a.chapterId)?.orderIndex ?? 0;
      const chB = chapterMap.get(b.chapterId)?.orderIndex ?? 0;
      if (chA !== chB) return chA - chB;
      return (a.orderIndex ?? 0) - (b.orderIndex ?? 0);
    });
  }, [scenes, chapterMap]);

  // 识别角色类实体以及在场景中出场过的实体
  const characterCandidates = useMemo(() => {
    // 找出所有在场景中作为 POV 或 Participant 出现过的 entityId
    const activeEntityIds = new Set<string>();
    scenes.forEach((s) => {
      if (s.povCharacterId) activeEntityIds.add(s.povCharacterId);
      s.participantEntityIds?.forEach((id) => activeEntityIds.add(id));
    });

    const typeMap = new Map<string, EntityType>();
    entityTypes.forEach((t) => typeMap.set(t.id, t));

    return entities.filter((e) => {
      const typeKey = typeMap.get(e.typeId)?.typeKey?.toLowerCase() ?? '';
      const isCharacterType =
        typeKey.includes('char') ||
        typeKey.includes('person') ||
        typeKey.includes('npc') ||
        typeKey.includes('figure');
      const hasAppeared = activeEntityIds.has(e.id);

      if (filterOnlyActive) {
        return hasAppeared;
      }
      return isCharacterType || hasAppeared;
    });
  }, [entities, scenes, entityTypes, filterOnlyActive]);

  // 计算每个角色的出场统计数据
  const characterStats = useMemo(() => {
    const statsMap = new Map<
      string,
      {
        presenceCount: number;
        povCount: number;
        scenesPresent: Set<string>;
        firstSceneIndex: number;
        lastSceneIndex: number;
      }
    >();

    characterCandidates.forEach((c) => {
      statsMap.set(c.id, {
        presenceCount: 0,
        povCount: 0,
        scenesPresent: new Set<string>(),
        firstSceneIndex: -1,
        lastSceneIndex: -1,
      });
    });

    sortedScenes.forEach((scene, sIdx) => {
      // POV
      if (scene.povCharacterId && statsMap.has(scene.povCharacterId)) {
        const item = statsMap.get(scene.povCharacterId)!;
        item.povCount += 1;
        item.presenceCount += 1;
        item.scenesPresent.add(scene.id);
        if (item.firstSceneIndex === -1) item.firstSceneIndex = sIdx;
        item.lastSceneIndex = sIdx;
      }

      // Participants
      scene.participantEntityIds?.forEach((pid) => {
        if (statsMap.has(pid)) {
          const item = statsMap.get(pid)!;
          if (!item.scenesPresent.has(scene.id)) {
            item.presenceCount += 1;
            item.scenesPresent.add(scene.id);
            if (item.firstSceneIndex === -1) item.firstSceneIndex = sIdx;
            item.lastSceneIndex = sIdx;
          }
        }
      });
    });

    return statsMap;
  }, [characterCandidates, sortedScenes]);

  // 排序与筛选后的角色列表
  const displayedCharacters = useMemo(() => {
    let list = [...characterCandidates];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter((c) => c.name.toLowerCase().includes(q));
    }

    list.sort((a, b) => {
      const statA = characterStats.get(a.id);
      const statB = characterStats.get(b.id);
      if (sortBy === 'presence') {
        return (statB?.presenceCount ?? 0) - (statA?.presenceCount ?? 0);
      }
      if (sortBy === 'pov') {
        return (statB?.povCount ?? 0) - (statA?.povCount ?? 0);
      }
      return a.name.localeCompare(b.name, 'zh-CN');
    });

    return list;
  }, [characterCandidates, searchQuery, sortBy, characterStats]);

  // 角色掉线预警（失踪警报）
  const missingAlerts = useMemo(() => {
    const alerts: Array<{ character: Entity; lastScene: Scene; absentCount: number }> = [];
    const totalScenes = sortedScenes.length;
    if (totalScenes < 4) return alerts;

    characterCandidates.forEach((char) => {
      const stat = characterStats.get(char.id);
      if (!stat || stat.presenceCount < 2) return; // 只有主要角色才计入失踪预警
      const absentCount = totalScenes - 1 - stat.lastSceneIndex;
      if (absentCount >= 3 && stat.lastSceneIndex !== -1) {
        alerts.push({
          character: char,
          lastScene: sortedScenes[stat.lastSceneIndex]!,
          absentCount,
        });
      }
    });

    return alerts.sort((a, b) => b.absentCount - a.absentCount);
  }, [characterCandidates, characterStats, sortedScenes]);

  // POV 视点统计
  const povSummary = useMemo(() => {
    const list: Array<{ character: Entity; povCount: number; ratio: number }> = [];
    let totalPov = 0;
    characterCandidates.forEach((c) => {
      const pov = characterStats.get(c.id)?.povCount ?? 0;
      if (pov > 0) {
        totalPov += pov;
        list.push({ character: c, povCount: pov, ratio: 0 });
      }
    });
    list.forEach((item) => {
      item.ratio = totalPov > 0 ? Math.round((item.povCount / totalPov) * 100) : 0;
    });
    return {
      list: list.sort((a, b) => b.povCount - a.povCount),
      totalPov,
    };
  }, [characterCandidates, characterStats]);

  // 执行场景连续性审查
  const handleReviewScene = async (scene: Scene) => {
    setSelectedSceneForReview(scene);
    setReviewing(true);
    try {
      const res = await api.reviewSceneContinuity(world.id, scene.id);
      setReviewResult(res);
      setReviewsCache((prev) => ({ ...prev, [scene.id]: res }));
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : '审查场景失败');
    } finally {
      setReviewing(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* 顶部概览指标与预警栏 */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '14px' }}>
        {/* POV 视角流向 */}
        <div style={{
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-default)',
          borderRadius: 'var(--radius-lg)',
          padding: '16px 20px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>主角视点 (POV) 权重</span>
            <span style={{ fontSize: '11px', color: 'var(--text-tertiary)', fontFamily: 'var(--font-mono)' }}>{povSummary.totalPov} 处视角</span>
          </div>

          <div style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {povSummary.list.length === 0 ? (
              <div style={{ fontSize: '12px', color: 'var(--text-tertiary)', padding: '8px 0' }}>暂无场景设定 POV 视点</div>
            ) : (
              povSummary.list.slice(0, 4).map((item) => (
                <div key={item.character.id} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                    <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>{item.character.name}</span>
                    <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-tertiary)', fontSize: '11px' }}>
                      {item.povCount} 节 ({item.ratio}%)
                    </span>
                  </div>
                  <div style={{ width: '100%', background: 'var(--bg-app)', height: '6px', borderRadius: '4px', overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${item.ratio}%`,
                        background: 'var(--canon-gold)',
                        height: '100%',
                        borderRadius: '4px',
                        transition: 'width 0.4s ease',
                      }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* 角色出场与场景规模 */}
        <div style={{
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-default)',
          borderRadius: 'var(--radius-lg)',
          padding: '16px 20px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
        }}>
          <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>矩阵分析基数</span>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '10px' }}>
            <div style={{ padding: '10px 14px', borderRadius: 'var(--radius-md)', background: 'var(--bg-app)', border: '1px solid var(--border-subtle)' }}>
              <span style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>叙事场景总数</span>
              <div style={{ fontSize: '20px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--text-primary)', marginTop: '2px' }}>
                {sortedScenes.length}
              </div>
            </div>
            <div style={{ padding: '10px 14px', borderRadius: 'var(--radius-md)', background: 'var(--bg-app)', border: '1px solid var(--border-subtle)' }}>
              <span style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>登场角色总数</span>
              <div style={{ fontSize: '20px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--text-primary)', marginTop: '2px' }}>
                {characterCandidates.length}
              </div>
            </div>
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginTop: '10px' }}>
            横轴按章节与场景推进排序，纵轴为登场角色
          </div>
        </div>

        {/* 掉队/失踪预警 */}
        <div style={{
          background: 'var(--bg-surface)',
          border: missingAlerts.length > 0 ? '1px solid var(--warning-border)' : '1px solid var(--border-default)',
          borderRadius: 'var(--radius-lg)',
          padding: '16px 20px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '13px', fontWeight: 600, color: missingAlerts.length > 0 ? 'var(--warning)' : 'var(--text-primary)' }}>
              角色离场/掉队提醒
            </span>
            <span style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', color: missingAlerts.length > 0 ? 'var(--warning)' : 'var(--text-tertiary)' }}>
              {missingAlerts.length} 位角色
            </span>
          </div>

          <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '100px', overflowY: 'auto' }}>
            {missingAlerts.length === 0 ? (
              <div style={{ fontSize: '12px', color: 'var(--success)', padding: '8px 0' }}>各主要角色登场密度平稳，暂无长期失联</div>
            ) : (
              missingAlerts.map((a) => (
                <div
                  key={a.character.id}
                  style={{
                    fontSize: '12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    background: 'var(--warning-subtle)',
                    padding: '6px 10px',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--warning-border)',
                  }}
                >
                  <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{a.character.name}</span>
                  <span style={{ color: 'var(--warning)', fontSize: '11px' }}>
                    已连续 {a.absentCount} 个场景未出场
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* 控制与过滤栏 */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
        background: 'var(--bg-surface)',
        padding: '10px 14px',
        borderRadius: 'var(--radius-lg)',
        border: '1px solid var(--border-default)',
      }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px', flex: '1 1 auto', minWidth: '260px' }}>
          {/* 搜索角色 (彻底杜绝浮空 Q 图标) */}
          <div style={{ position: 'relative', width: '220px', flexShrink: 0 }}>
            <span style={{
              position: 'absolute',
              left: '9px',
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-tertiary)',
              pointerEvents: 'none',
              display: 'flex',
              alignItems: 'center',
            }}>
              <IconSearch size={14} />
            </span>
            <input
              type="text"
              placeholder="快速过滤角色姓名..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                paddingLeft: '28px',
                paddingRight: '10px',
                height: '30px',
                fontSize: '12px',
                background: 'var(--bg-app)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-md)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          {/* 排序方式 */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--text-tertiary)' }}>
            <span>排序:</span>
            <div style={{ display: 'inline-flex', background: 'var(--bg-app)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', padding: '2px', gap: '2px' }}>
              {(['presence', 'pov', 'name'] as const).map((mode) => {
                const label = mode === 'presence' ? '出场频次' : mode === 'pov' ? 'POV视点' : '姓名';
                const active = sortBy === mode;
                return (
                  <button
                    key={mode}
                    onClick={() => setSortBy(mode)}
                    style={{
                      padding: '3px 8px',
                      fontSize: '11.5px',
                      fontWeight: active ? 600 : 500,
                      borderRadius: 'var(--radius-sm)',
                      border: active ? '1px solid var(--border-default)' : '1px solid transparent',
                      background: active ? 'var(--bg-surface)' : 'transparent',
                      color: active ? 'var(--text-primary)' : 'var(--text-tertiary)',
                      cursor: 'pointer',
                      boxShadow: active ? '0 1px 3px rgba(0,0,0,0.06)' : 'none',
                    }}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 仅看已登场角色 */}
          <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--text-secondary)', cursor: 'pointer', marginLeft: 'auto' }}>
            <input
              type="checkbox"
              checked={filterOnlyActive}
              onChange={(e) => setFilterOnlyActive(e.target.checked)}
              style={{ width: '14px', height: '14px', cursor: 'pointer' }}
            />
            <span>隐藏从未登场的预备实体</span>
          </label>
        </div>

        {/* 图例 */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', fontSize: '11.5px', color: 'var(--text-tertiary)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--canon-gold)', display: 'inline-block' }} />
            <span>POV 视点主角</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--accent)', display: 'inline-block' }} />
            <span>登场参与者</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--border-strong)', display: 'inline-block' }} />
            <span>未登场</span>
          </div>
        </div>
      </div>

      {/* 矩阵网格展示区 */}
      {sortedScenes.length === 0 ? (
        <div style={{
          background: 'var(--bg-surface)',
          border: '1px dashed var(--border-default)',
          borderRadius: 'var(--radius-lg)',
          padding: '48px 24px',
          textAlign: 'center',
        }}>
          <div style={{
            width: '44px',
            height: '44px',
            borderRadius: '50%',
            background: 'var(--bg-app)',
            border: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 12px',
            color: 'var(--accent)',
          }}>
            <IconUsers size={20} />
          </div>
          <h3 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>暂无场景数据</h3>
          <p style={{ fontSize: '12px', color: 'var(--text-tertiary)', maxWidth: '400px', margin: '6px auto 0' }}>
            在正文编辑中创建章节与场景并指定出场角色后，将在此展示出场分布矩阵。
          </p>
        </div>
      ) : displayedCharacters.length === 0 ? (
        <div style={{
          padding: '36px 0',
          textAlign: 'center',
          fontSize: '12px',
          color: 'var(--text-tertiary)',
          background: 'var(--bg-surface)',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--border-default)',
        }}>
          无匹配的角色数据
        </div>
      ) : (
        <div className="bg-[var(--surface-primary)] border border-[var(--border-subtle)] rounded-xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto max-w-full">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="bg-[var(--surface-secondary)] border-b border-[var(--border-subtle)]">
                  {/* 固定左侧角色表头 */}
                  <th className="sticky left-0 z-20 bg-[var(--surface-secondary)] px-4 py-3 font-semibold text-[var(--text-primary)] min-w-[180px] border-r border-[var(--border-subtle)]">
                    角色名称 ({displayedCharacters.length})
                  </th>
                  <th className="sticky left-[180px] z-20 bg-[var(--surface-secondary)] px-3 py-3 font-medium text-[var(--text-tertiary)] min-w-[90px] border-r border-[var(--border-subtle)] text-center">
                    频次 (POV)
                  </th>

                  {/* 场景列标头 */}
                  {sortedScenes.map((scene, idx) => {
                    const ch = chapterMap.get(scene.chapterId);
                    const isSelected = selectedSceneForReview?.id === scene.id;
                    const cachedReview = reviewsCache[scene.id];

                    return (
                      <th
                        key={scene.id}
                        className={`px-2 py-2 min-w-[72px] max-w-[96px] text-center border-r border-[var(--border-subtle)] transition-colors ${
                          isSelected ? 'bg-[var(--accent-primary)]/15' : 'hover:bg-[var(--surface-subtle)]'
                        }`}
                      >
                        <div className="flex flex-col items-center gap-0.5">
                          <span className="text-[10px] text-[var(--text-tertiary)] truncate w-full text-center">
                            {ch ? `Ch.${ch.orderIndex ?? '?'}` : 'S'}
                          </span>
                          <button
                            onClick={() => onSelectScene?.(scene.id)}
                            className="font-medium text-[var(--text-primary)] hover:text-[var(--accent-primary)] hover:underline truncate w-full text-center text-xs"
                            title={scene.title || `场景 #${idx + 1}`}
                          >
                            #{idx + 1}
                          </button>
                          {scene.sceneTick !== undefined && (
                            <span className="text-[9px] font-mono text-[var(--text-tertiary)]">
                              T:{scene.sceneTick}
                            </span>
                          )}
                          <button
                            onClick={() => handleReviewScene(scene)}
                            className={`mt-1 text-[9px] px-1 py-0.5 rounded border transition-colors ${
                              cachedReview
                                ? cachedReview.pass
                                  ? 'border-emerald-500/30 text-emerald-400 bg-emerald-500/10'
                                  : 'border-rose-500/30 text-rose-400 bg-rose-500/10'
                                : 'border-[var(--border-subtle)] text-[var(--text-tertiary)] hover:text-[var(--text-primary)]'
                            }`}
                            title="检查此场景的设定与时空连续性"
                          >
                            {cachedReview ? (cachedReview.pass ? '通过' : '冲突') : '审查'}
                          </button>
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>

              <tbody>
                {displayedCharacters.map((character) => {
                  const stat = characterStats.get(character.id);
                  const isTopActive = (stat?.presenceCount ?? 0) >= 3;

                  return (
                    <tr
                      key={character.id}
                      className="border-b border-[var(--border-subtle)] hover:bg-[var(--surface-subtle)]/40 transition-colors"
                    >
                      {/* 固定左侧角色名 */}
                      <td className="sticky left-0 z-10 bg-[var(--surface-primary)] px-4 py-2.5 font-medium text-[var(--text-primary)] border-r border-[var(--border-subtle)]">
                        <div className="flex items-center justify-between gap-2">
                          <button
                            onClick={() => onSelectEntity?.(character.id)}
                            className="hover:text-[var(--accent-primary)] hover:underline truncate text-left"
                            title="点击查看角色正典设定"
                          >
                            {character.name}
                          </button>
                          {isTopActive && (
                            <span className="text-[10px] px-1 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 shrink-0">
                              主要
                            </span>
                          )}
                        </div>
                      </td>

                      {/* 频次数据 */}
                      <td className="sticky left-[180px] z-10 bg-[var(--surface-primary)] px-3 py-2.5 text-center font-mono text-[var(--text-tertiary)] border-r border-[var(--border-subtle)]">
                        <span className="text-[var(--text-primary)] font-semibold">{stat?.presenceCount ?? 0}</span>
                        {stat && stat.povCount > 0 && (
                          <span className="text-amber-400 ml-1 text-[11px]">({stat.povCount}⭐)</span>
                        )}
                      </td>

                      {/* 每个场景下的出场标记 */}
                      {sortedScenes.map((scene) => {
                        const isPov = scene.povCharacterId === character.id;
                        const isParticipant = scene.participantEntityIds?.includes(character.id);

                        return (
                          <td
                            key={scene.id}
                            className={`p-1 text-center border-r border-[var(--border-subtle)] transition-colors ${
                              selectedSceneForReview?.id === scene.id ? 'bg-[var(--accent-primary)]/5' : ''
                            }`}
                          >
                            <div className="flex items-center justify-center h-7 w-full">
                              {isPov ? (
                                <div
                                  className="w-5 h-5 rounded-full bg-amber-400 text-neutral-900 font-bold flex items-center justify-center shadow-xs cursor-pointer hover:scale-125 transition-transform"
                                  title={`[POV 视点] ${character.name} 于场景「${scene.title || '未命名'}」独当一面`}
                                  onClick={() => onSelectScene?.(scene.id)}
                                >
                                  ⭐
                                </div>
                              ) : isParticipant ? (
                                <div
                                  className="w-4 h-4 rounded-full bg-indigo-500/80 hover:bg-indigo-400 flex items-center justify-center cursor-pointer hover:scale-125 transition-transform"
                                  title={`[登场参与] ${character.name} 参与此场景`}
                                  onClick={() => onSelectScene?.(scene.id)}
                                >
                                  <span className="w-1.5 h-1.5 rounded-full bg-white" />
                                </div>
                              ) : (
                                <span className="w-1 h-1 rounded-full bg-neutral-700/40" />
                              )}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 场景审查结果抽屉/浮层 */}
      {selectedSceneForReview && (
        <div className="p-4 rounded-xl bg-[var(--surface-primary)] border border-[var(--border-subtle)] space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-sm text-[var(--text-primary)]">
                场景「{selectedSceneForReview.title || '未命名场景'}」连续性审查
              </span>
              <span className="text-xs font-mono text-[var(--text-tertiary)]">
                (Tick: {selectedSceneForReview.sceneTick ?? '未设'})
              </span>
            </div>
            <button
              onClick={() => setSelectedSceneForReview(null)}
              className="text-xs text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
            >
              关闭
            </button>
          </div>

          {reviewing ? (
            <div className="py-4 text-xs text-[var(--text-tertiary)] animate-pulse">
              正在对比该时间点世界正典事实与人物生存状态...
            </div>
          ) : reviewResult ? (
            <div className="space-y-2 text-xs">
              <div className="flex items-center gap-2">
                <Badge variant={reviewResult.pass ? 'success' : 'danger'}>
                  {reviewResult.pass ? '连续性通过 (Pass)' : '发现设定冲突 (Issues Found)'}
                </Badge>
                <span className="text-[var(--text-secondary)]">
                  {reviewResult.issues.length === 0
                    ? '未检测到死者登场、时空倒流或正典冲突'
                    : `检测到 ${reviewResult.issues.length} 处异常`}
                </span>
              </div>

              {reviewResult.issues.map((issue, idx) => (
                <div
                  key={idx}
                  className="p-2.5 rounded-lg bg-rose-950/20 border border-rose-800/40 text-rose-300 flex items-start gap-2"
                >
                  <span className="font-bold text-rose-400">[{issue.code}]</span>
                  <div className="flex-1">
                    <div>{issue.message}</div>
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
