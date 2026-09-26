'use client';

import React, { useState, useMemo } from 'react';
import type {
  World,
  Entity,
  EntityType,
  Relation,
  RelationType,
  WorldEvent,
} from '../../lib/types';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import {
  IconSearch,
  IconShare,
  IconCheck,
  IconBook,
  IconClock,
  IconNetwork,
  IconRotateCcw,
} from '../ui/Icons';

interface PublicWikiShowcaseProps {
  world: World;
  entities: Entity[];
  entityTypes: EntityType[];
  relations: Relation[];
  relationTypes: RelationType[];
  events: WorldEvent[];
  onExitShowcase: () => void;
  onNotify?: ((msg: string, type: 'success' | 'error' | 'info') => void) | undefined;
}

export function PublicWikiShowcase({
  world,
  entities,
  entityTypes,
  relations,
  relationTypes,
  events,
  onExitShowcase,
  onNotify,
}: PublicWikiShowcaseProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTypeId, setSelectedTypeId] = useState<string>('all');
  const [canonOnly, setCanonOnly] = useState<boolean>(false);
  const [selectedEntityId, setSelectedEntityId] = useState<string | null>(
    entities[0]?.id || null
  );
  const [viewMode, setViewMode] = useState<'codex' | 'timeline'>('codex');
  const [copiedLink, setCopiedLink] = useState(false);

  // 实体类型字典映射
  const typeMap = useMemo(() => {
    const map = new Map<string, EntityType>();
    for (const t of entityTypes) {
      map.set(t.id, t);
    }
    return map;
  }, [entityTypes]);

function getEntitySummary(e: Entity): string {
  if (e.subtitle && e.subtitle.trim()) return e.subtitle.trim();
  if (e.documentText && e.documentText.trim()) {
    const text = e.documentText.trim().replace(/[\r\n]+/g, ' ');
    return text.length > 90 ? `${text.slice(0, 90)}…` : text;
  }
  return '';
}

  // 过滤后的实体列表
  const filteredEntities = useMemo(() => {
    return entities.filter((e) => {
      if (selectedTypeId !== 'all' && e.typeId !== selectedTypeId) {
        return false;
      }
      if (canonOnly && e.canonStatus !== 'canon') {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = e.name.toLowerCase().includes(q);
        const matchAlias = e.tags?.some((a) => a.toLowerCase().includes(q));
        const summary = getEntitySummary(e);
        const matchSummary = summary.toLowerCase().includes(q);
        if (!matchName && !matchAlias && !matchSummary) return false;
      }
      return true;
    });
  }, [entities, selectedTypeId, canonOnly, searchQuery]);

  // 当前选中的实体对象
  const activeEntity = useMemo(() => {
    return (
      entities.find((e) => e.id === selectedEntityId) ||
      filteredEntities[0] ||
      null
    );
  }, [entities, selectedEntityId, filteredEntities]);

  // 当前实体关联的人际关系
  const activeRelations = useMemo(() => {
    if (!activeEntity) return [];
    return relations.filter(
      (r) => r.sourceEntityId === activeEntity.id || r.targetEntityId === activeEntity.id
    );
  }, [relations, activeEntity]);

  // 当前实体涉及的编年史事件
  const activeEvents = useMemo(() => {
    if (!activeEntity) return [];
    return events.filter(
      (ev) =>
        ev.participantIds?.includes(activeEntity.id) ||
        ev.name.includes(activeEntity.name) ||
        ev.description?.includes(activeEntity.name)
    );
  }, [events, activeEntity]);


  // 复制公开展厅分享链接
  async function handleCopyShareLink() {
    try {
      const url = `${window.location.origin}${window.location.pathname}?worldId=${world.id}&mode=showcase`;
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      if (onNotify) onNotify('已复制读者维基展厅公开访问链接', 'success');
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      if (onNotify) onNotify('复制分享链接失败', 'error');
    }
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        background: 'var(--bg-app)',
        color: 'var(--text-primary)',
        overflow: 'hidden',
      }}
    >
      {/* 展厅顶栏 */}
      <header
        style={{
          background: 'var(--bg-surface)',
          borderBottom: '1px solid var(--border-default)',
          padding: '12px 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
          zIndex: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              background: 'var(--bg-surface-elevated)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-default)',
              padding: '6px 12px',
              borderRadius: '6px',
              fontWeight: 600,
              fontSize: '13px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <IconBook size={15} style={{ color: 'var(--accent)' }} />
            <span>只读百科</span>
          </div>
          <div>
            <span style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)' }}>
              {world.name}
            </span>
            <span style={{ fontSize: '12px', color: 'var(--text-tertiary)', marginLeft: '8px' }}>
              公开词条与编年总览
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {/* 模式切换 */}
          <div style={{ display: 'flex', background: 'var(--bg-surface-elevated)', borderRadius: '6px', padding: '2px', border: '1px solid var(--border-subtle)', gap: '2px' }}>
            <button
              type="button"
              className={`btn btn-sm ${viewMode === 'codex' ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setViewMode('codex')}
              style={{ fontSize: '12px', padding: '4px 10px', display: 'flex', alignItems: 'center', gap: '5px' }}
            >
              <IconBook size={13} />
              <span>实体词条</span>
            </button>
            <button
              type="button"
              className={`btn btn-sm ${viewMode === 'timeline' ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setViewMode('timeline')}
              style={{ fontSize: '12px', padding: '4px 10px', display: 'flex', alignItems: 'center', gap: '5px' }}
            >
              <IconClock size={13} />
              <span>历史编年</span>
            </button>
          </div>

          {/* 分享与退出按钮 */}
          <Button
            variant="secondary"
            size="sm"
            icon={copiedLink ? <IconCheck size={14} style={{ color: 'var(--success)' }} /> : <IconShare size={14} />}
            onClick={handleCopyShareLink}
            title="复制只读链接分享给读者"
          >
            {copiedLink ? '已复制链接' : '分享链接'}
          </Button>

          <Button
            variant="ghost"
            size="sm"
            icon={<IconRotateCcw size={14} />}
            onClick={onExitShowcase}
            title="返回工作台"
          >
            返回工作台
          </Button>
        </div>
      </header>

      {/* 主展厅视图 */}
      {viewMode === 'codex' ? (
        <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
          {/* 左侧词条目录树 */}
          <aside
            style={{
              width: '320px',
              borderRight: '1px solid var(--border-default)',
              background: 'var(--bg-surface)',
              display: 'flex',
              flexDirection: 'column',
              flexShrink: 0,
            }}
          >
            {/* 搜索与正典筛选 */}
            <div style={{ padding: '14px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ position: 'relative' }}>
                <input
                  type="text"
                  placeholder="快速检索词条与别名…"
                  className="form-input"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{ width: '100%', paddingLeft: '30px', fontSize: '12px' }}
                />
                <IconSearch
                  size={14}
                  style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', color: 'var(--text-secondary)' }}>
                  <input
                    type="checkbox"
                    checked={canonOnly}
                    onChange={(e) => setCanonOnly(e.target.checked)}
                  />
                  <span>仅看核心正典</span>
                </label>
                <span style={{ color: 'var(--text-tertiary)' }}>
                  共 {filteredEntities.length} 条
                </span>
              </div>

              {/* 分类快捷标签 */}
              <div style={{ display: 'flex', gap: '4px', overflowX: 'auto', paddingBottom: '2px' }}>
                <button
                  type="button"
                  onClick={() => setSelectedTypeId('all')}
                  style={{
                    padding: '2px 8px',
                    borderRadius: '12px',
                    fontSize: '11px',
                    border: '1px solid var(--border-subtle)',
                    background: selectedTypeId === 'all' ? 'var(--canon-gold)' : 'transparent',
                    color: selectedTypeId === 'all' ? '#fff' : 'var(--text-secondary)',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  全部
                </button>
                {entityTypes.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedTypeId(t.id)}
                    style={{
                      padding: '2px 8px',
                      borderRadius: '12px',
                      fontSize: '11px',
                      border: '1px solid var(--border-subtle)',
                      background: selectedTypeId === t.id ? 'var(--canon-gold)' : 'transparent',
                      color: selectedTypeId === t.id ? '#fff' : 'var(--text-secondary)',
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {t.label || t.typeKey}
                  </button>
                ))}
              </div>
            </div>

            {/* 词条索引列表 */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '6px' }}>
              {filteredEntities.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '30px 10px', color: 'var(--text-tertiary)', fontSize: '12px' }}>
                  未搜索到符合条件的词条
                </div>
              ) : (
                filteredEntities.map((ent) => {
                  const isSelected = activeEntity?.id === ent.id;
                  const tName = typeMap.get(ent.typeId)?.label || typeMap.get(ent.typeId)?.typeKey || '词条';
                  const summary = getEntitySummary(ent);
                  return (
                    <div
                      key={ent.id}
                      onClick={() => setSelectedEntityId(ent.id)}
                      style={{
                        padding: '10px 12px',
                        borderRadius: '6px',
                        background: isSelected ? 'rgba(212, 175, 55, 0.12)' : 'transparent',
                        border: isSelected ? '1px solid rgba(212, 175, 55, 0.4)' : '1px solid transparent',
                        cursor: 'pointer',
                        marginBottom: '4px',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <strong style={{ fontSize: '13px', color: isSelected ? 'var(--canon-gold)' : 'var(--text-primary)' }}>
                          {ent.name}
                        </strong>
                        <Badge variant={ent.canonStatus === 'canon' ? 'canon' : 'neutral'} size="sm">
                          {tName}
                        </Badge>
                      </div>
                      {summary && (
                        <div
                          style={{
                            fontSize: '11px',
                            color: 'var(--text-secondary)',
                            marginTop: '4px',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {summary}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </aside>

          {/* 右侧词条正文阅读区 */}
          <main
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: '36px 48px',
              background: 'var(--bg-app)',
              maxWidth: '960px',
              margin: '0 auto',
            }}
          >
            {activeEntity ? (
              <article>
                {/* 词条顶部标题与正典印章 */}
                <div style={{ borderBottom: '1px solid var(--border-default)', paddingBottom: '16px', marginBottom: '24px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                    <div>
                      <h1 style={{ fontSize: '28px', fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
                        {activeEntity.name}
                      </h1>
                      {activeEntity.tags && activeEntity.tags.length > 0 && (
                        <div style={{ fontSize: '13px', color: 'var(--text-tertiary)', marginTop: '4px' }}>
                          标签 / 别名：{activeEntity.tags.join(' · ')}
                        </div>
                      )}
                    </div>

                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      <Badge variant={activeEntity.canonStatus === 'canon' ? 'canon' : 'neutral'} size="md">
                        {activeEntity.canonStatus === 'canon' ? '核心正典' : `正典等级: ${activeEntity.canonStatus}`}
                      </Badge>
                      <Badge variant="neutral" size="md">
                        {typeMap.get(activeEntity.typeId)?.label || typeMap.get(activeEntity.typeId)?.typeKey || '实体档案'}
                      </Badge>
                    </div>
                  </div>
                </div>

                {/* 简述摘要卡片 */}
                {getEntitySummary(activeEntity) && (
                  <div
                    style={{
                      padding: '14px 18px',
                      background: 'rgba(212, 175, 55, 0.06)',
                      borderLeft: '4px solid var(--canon-gold)',
                      borderRadius: '0 8px 8px 0',
                      fontSize: '14px',
                      fontStyle: 'italic',
                      color: 'var(--text-secondary)',
                      lineHeight: 1.7,
                      marginBottom: '28px',
                    }}
                  >
                    {getEntitySummary(activeEntity)}
                  </div>
                )}

                {/* 词条详述正文 */}
                <div
                  style={{
                    fontSize: '15px',
                    lineHeight: 1.85,
                    color: 'var(--text-primary)',
                    whiteSpace: 'pre-wrap',
                    marginBottom: '36px',
                  }}
                >
                  {activeEntity.documentText?.trim() || (
                    <span style={{ color: 'var(--text-tertiary)', fontStyle: 'italic' }}>
                      （本词条暂未收录更多正文详述）
                    </span>
                  )}
                </div>

                {/* 关联网络与人物关系 */}
                {activeRelations.length > 0 && (
                  <div
                    style={{
                      marginTop: '32px',
                      padding: '20px',
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: '8px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
                      <IconNetwork size={16} style={{ color: 'var(--accent)' }} />
                      <h3 style={{ fontSize: '15px', fontWeight: 700, margin: 0 }}>
                        实体关系
                      </h3>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '10px' }}>
                      {activeRelations.map((r) => {
                        const isSource = r.sourceEntityId === activeEntity.id;
                        const otherId = isSource ? r.targetEntityId : r.sourceEntityId;
                        const other = entities.find((e) => e.id === otherId);
                        const rType = relationTypes.find((t) => t.id === r.relationTypeId)?.forwardLabel || r.relationTypeId;


                        return (
                          <div
                            key={r.id}
                            onClick={() => other && setSelectedEntityId(other.id)}
                            style={{
                              padding: '10px 12px',
                              background: 'var(--bg-app)',
                              border: '1px solid var(--border-subtle)',
                              borderRadius: '6px',
                              cursor: other ? 'pointer' : 'default',
                              fontSize: '13px',
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <span style={{ color: 'var(--text-secondary)', fontSize: '11px' }}>
                                {isSource ? '指向' : '来自'}
                              </span>
                              <Badge variant="canon" size="sm">
                                {rType}
                              </Badge>
                            </div>
                            <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginTop: '4px' }}>
                              {other?.name || otherId}
                            </div>
                            {r.description && (
                              <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginTop: '2px' }}>
                                {r.description}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 涉及的历史事件 */}
                {activeEvents.length > 0 && (
                  <div
                    style={{
                      marginTop: '24px',
                      padding: '20px',
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: '8px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
                      <IconClock size={16} style={{ color: 'var(--canon-gold)' }} />
                      <h3 style={{ fontSize: '15px', fontWeight: 700, margin: 0 }}>
                        相关历史事件
                      </h3>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {activeEvents.map((ev) => (
                        <div
                          key={ev.id}
                          style={{
                            padding: '10px 12px',
                            background: 'var(--bg-app)',
                            border: '1px solid var(--border-subtle)',
                            borderRadius: '6px',
                            fontSize: '13px',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <strong>{ev.name}</strong>
                            <code style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>Tick {ev.startTick}</code>
                          </div>
                          {ev.description && (
                            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                              {ev.description}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </article>
            ) : (
              <div style={{ textAlign: 'center', padding: '60px', color: 'var(--text-tertiary)' }}>
                请从左侧选择词条开始查阅
              </div>
            )}
          </main>
        </div>
      ) : (
        /* 编年史时间轴全览 */
        <main style={{ flex: 1, overflowY: 'auto', padding: '36px 48px', maxWidth: '900px', margin: '0 auto', width: '100%' }}>
          <div style={{ borderBottom: '1px solid var(--border-default)', paddingBottom: '14px', marginBottom: '24px' }}>
            <h2 style={{ fontSize: '22px', fontWeight: 700, margin: 0, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <IconClock size={20} style={{ color: 'var(--accent)' }} />
              <span>历史事件编年</span>
            </h2>
            <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>
              按时间线记载的世界历史事件，共收录 {events.length} 项事件。
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {events.map((ev) => (
              <div
                key={ev.id}
                style={{
                  padding: '16px',
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: '8px',
                  borderLeft: '4px solid var(--canon-gold)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)' }}>
                    {ev.name}
                  </span>
                  <Badge variant="canon" size="sm">
                    时间刻 Tick: {ev.startTick}
                  </Badge>
                </div>
                <div style={{ fontSize: '12px', color: 'var(--text-tertiary)', marginTop: '4px' }}>
                  类型：{ev.eventType || '重大事件'} · 正典状态：{ev.canonStatus || 'canon'}
                </div>
                {ev.description && (
                  <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '8px', lineHeight: 1.6 }}>
                    {ev.description}
                  </div>
                )}
              </div>
            ))}
          </div>
        </main>
      )}
    </div>
  );
}
