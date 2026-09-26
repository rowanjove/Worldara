'use client';

import React, { useState } from 'react';
import type { World } from '../../lib/types';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { WORLD_GENRES, WORLD_GENRE_CATEGORIES, getGenreInfo } from '../../lib/worldGenres';
import { useI18n } from '../../lib/i18n';
import {
  IconWorldara,
  IconDashboard,
  IconBook,
  IconNetwork,
  IconClock,
  IconMap,
  IconScale,
  IconQuill,
  IconSchema,
  IconSettings,
  IconPlus,
  IconLightbulb,
  IconPanelLeft,
} from '../ui/Icons';

export type NavTab =
  | 'overview'
  | 'entities'
  | 'graph'
  | 'timeline'
  | 'map'
  | 'canon'
  | 'knowledge'
  | 'manuscript'
  | 'ai'
  | 'schema'
  | 'settings';

interface SidebarProps {
  worlds: World[];
  activeWorld: World | null;
  onSelectWorld: (world: World) => void;
  onCreateWorld: (name: string, genre: string) => Promise<void>;
  currentTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  onOpenTutorial: () => void;
  counts: {
    entities: number;
    relations: number;
    events: number;
    maps: number;
    issues: number;
  };
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

export function Sidebar({
  worlds,
  activeWorld,
  onSelectWorld,
  onCreateWorld,
  currentTab,
  onTabChange,
  onOpenTutorial,
  counts,
  collapsed = false,
  onToggleCollapse,
}: SidebarProps) {
  const { t } = useI18n();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newWorldName, setNewWorldName] = useState('');
  const [newWorldGenre, setNewWorldGenre] = useState('Xianxia');
  const [customGenreText, setCustomGenreText] = useState('');
  const [creating, setCreating] = useState(false);

  async function handleCreateWorld(e: React.FormEvent) {
    e.preventDefault();
    if (!newWorldName.trim()) return;
    setCreating(true);
    try {
      const selectedGenreObj = WORLD_GENRES.find((g) => g.id === newWorldGenre);
      const finalGenre =
        newWorldGenre === 'Custom' && customGenreText.trim()
          ? customGenreText.trim()
          : selectedGenreObj
          ? selectedGenreObj.label
          : newWorldGenre;
      await onCreateWorld(newWorldName.trim(), finalGenre);
      setNewWorldName('');
      setCustomGenreText('');
      setIsCreateOpen(false);
    } finally {
      setCreating(false);
    }
  }

  // 按创作生命周期分为 5 大流程阶段
  const navSections: Array<{
    title: string;
    tag?: string;
    items: Array<{
      id: NavTab;
      label: string;
      icon: React.ReactNode;
      count?: number;
      badgeVariant?: 'neutral' | 'danger' | 'canon';
    }>;
  }> = [
    {
      title: t.nav.sections.overview,
      items: [
        { id: 'overview', label: t.nav.overview, icon: <IconDashboard size={17} /> },
      ],
    },
    {
      title: t.nav.sections.lore,
      tag: '基础',
      items: [
        { id: 'entities', label: t.nav.entities, icon: <IconBook size={17} />, count: counts?.entities },
        { id: 'graph', label: t.nav.graph, icon: <IconNetwork size={17} />, count: counts?.relations },
        { id: 'map', label: t.nav.map, icon: <IconMap size={17} />, count: counts?.maps },
      ],
    },
    {
      title: t.nav.sections.chronology,
      tag: '推演',
      items: [
        { id: 'timeline', label: t.nav.timeline, icon: <IconClock size={17} />, count: counts?.events },
        { id: 'knowledge', label: t.nav.knowledge, icon: <IconScale size={17} /> },
      ],
    },
    {
      title: t.nav.sections.narrative,
      tag: '输出',
      items: [
        { id: 'manuscript', label: t.nav.manuscript, icon: <IconBook size={17} /> },
        {
          id: 'canon',
          label: t.nav.validation,
          icon: <IconScale size={17} />,
          count: counts?.issues,
          badgeVariant: (counts?.issues ?? 0) > 0 ? 'danger' : 'neutral',
        },
        { id: 'ai', label: t.nav.ai, icon: <IconQuill size={17} /> },
      ],
    },
    {
      title: t.nav.sections.config,
      items: [
        { id: 'schema', label: t.nav.schema, icon: <IconSchema size={17} /> },
        { id: 'settings', label: t.nav.settings, icon: <IconSettings size={17} /> },
      ],
    },
  ];

  return (
    <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
      <div className="sidebar-header">
        <div className="sidebar-brand">
          <div
            className="sidebar-brand-icon"
            title={collapsed ? "点击展开侧边栏" : "Worldara 世界格"}
            onClick={collapsed ? onToggleCollapse : undefined}
            style={collapsed ? { cursor: 'pointer' } : undefined}
          >
            <img
              src="/brand/worldara-logo.png"
              alt="Worldara"
              width={28}
              height={28}
            />
          </div>
          {!collapsed && (
            <div className="sidebar-brand-name">
              <strong>Worldara</strong>
              <span>世界格</span>
            </div>
          )}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
          {!collapsed && (
            <button
              className="btn btn-ghost btn-sm"
              title="新建世界"
              onClick={() => setIsCreateOpen(true)}
              style={{ padding: '6px' }}
            >
              <IconPlus size={16} />
            </button>
          )}
          {!collapsed && onToggleCollapse && (
            <button
              className="btn btn-ghost btn-sm"
              title="折叠侧边栏"
              onClick={onToggleCollapse}
              style={{ padding: '6px', color: 'var(--text-tertiary)' }}
            >
              <IconPanelLeft size={15} />
            </button>
          )}
        </div>
      </div>

      {!collapsed ? (
        <div className="sidebar-world-selector">
          <div
            style={{
              fontSize: '11px',
              color: 'var(--text-tertiary)',
              marginBottom: '3px',
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              fontFamily: 'var(--font-mono)',
            }}
          >
            当前世界
          </div>
          <select
            value={activeWorld?.id || ''}
            onChange={(e) => {
              const found = worlds.find((w) => w.id === e.target.value);
              if (found) onSelectWorld(found);
            }}
            style={{
              fontSize: '13px',
              fontWeight: 500,
              padding: '5px 8px',
              backgroundColor: 'var(--bg-surface)',
            }}
          >
            {worlds.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name} {w.archivedAt ? ' (已归档)' : ''}
              </option>
            ))}
            {worlds.length === 0 && <option value="">无可用世界</option>}
          </select>
        </div>
      ) : (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '8px 4px', borderBottom: '1px solid var(--border-subtle)' }}>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            title={`当前世界: ${activeWorld?.name || '无'} (点击展开)`}
            onClick={onToggleCollapse}
            style={{
              width: '36px',
              height: '36px',
              padding: 0,
              fontSize: '12px',
              fontWeight: 700,
              color: 'var(--accent)',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-subtle)',
              background: 'var(--bg-surface)',
            }}
          >
            {activeWorld?.name ? activeWorld.name.slice(0, 2) : '世'}
          </button>
        </div>
      )}

      <nav className="sidebar-nav" style={{ overflowY: 'auto', flex: 1, paddingBottom: '12px' }}>
        {/* 新手指南置顶在「导引与总览」上方 */}
        {!collapsed ? (
          <div className="sidebar-tutorial-box" onClick={onOpenTutorial} title="打开新手指南">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ color: 'var(--accent)', display: 'flex' }}>
                <IconLightbulb size={16} />
              </span>
              <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>新手指南</span>
            </div>
            <span style={{ fontSize: '11px', color: 'var(--accent)', fontWeight: 600 }}>快速上手 →</span>
          </div>
        ) : (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onOpenTutorial}
            title="新手指南：快速上手"
            style={{
              margin: '4px auto 10px auto',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '0',
              color: 'var(--accent)',
              width: '38px',
              height: '38px',
              borderRadius: 'var(--radius-md)',
            }}
          >
            <IconLightbulb size={18} />
          </button>
        )}

        {navSections.map((section, idx) => (
          <div key={section.title} className="nav-group">
            {!collapsed ? (
              <div className="nav-group-header">
                <span>{section.title}</span>
                {section.tag && <span className="nav-group-tag">{section.tag}</span>}
              </div>
            ) : idx > 0 ? (
              <div style={{ height: '1px', background: 'var(--border-subtle)', margin: '8px 4px' }} />
            ) : null}
            {section.items.map((item) => {
              const isActive = currentTab === item.id;
              return (
                <button
                  key={item.id}
                  className={`nav-item ${isActive ? 'active' : ''}`}
                  onClick={() => onTabChange(item.id)}
                  title={item.label}
                  style={collapsed ? { justifyContent: 'center', minHeight: '38px', padding: '0', position: 'relative' } : {}}
                >
                  <div className="nav-item-left" style={collapsed ? { gap: 0, justifyContent: 'center' } : {}}>
                    <span style={{ color: isActive ? 'var(--accent)' : 'var(--text-tertiary)', display: 'flex' }}>
                      {item.icon}
                    </span>
                    {!collapsed && <span>{item.label}</span>}
                  </div>
                  {!collapsed && item.count !== undefined && item.count > 0 && (
                    <span
                      className="nav-count"
                      style={
                        item.badgeVariant === 'danger'
                          ? { color: 'var(--danger)', background: 'var(--danger-subtle)', borderColor: 'var(--danger-border)' }
                          : {}
                      }
                    >
                      {item.count}
                    </span>
                  )}
                  {collapsed && item.count !== undefined && item.count > 0 && (
                    <span
                      style={{
                        position: 'absolute',
                        top: '5px',
                        right: '12px',
                        width: '6px',
                        height: '6px',
                        borderRadius: '50%',
                        background: item.badgeVariant === 'danger' ? 'var(--danger)' : 'var(--accent)',
                      }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="sidebar-footer" style={collapsed ? { padding: '10px 4px', justifyContent: 'center' } : {}}>
        {!collapsed ? (
          <>
            <div>
              <span>版本 </span>
              <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--canon-gold)' }}>
                {activeWorld?.revision ?? '0'}
              </span>
            </div>
            {activeWorld?.archivedAt ? (
              <Badge variant="archived" size="sm">已归档</Badge>
            ) : (
              <Badge variant="canon" size="sm">设定一致</Badge>
            )}
          </>
        ) : (
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--canon-gold)', fontWeight: 600 }} title={`版本 ${activeWorld?.revision ?? '0'}`}>
            r{activeWorld?.revision ?? '0'}
          </span>
        )}
      </div>

      {/* 新建世界模态框 */}
      <Modal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="新建世界"
        footer={
          <>
            <Button variant="ghost" onClick={() => setIsCreateOpen(false)}>取消</Button>
            <Button variant="gold" onClick={handleCreateWorld} loading={creating}>创建世界</Button>
          </>
        }
      >
        <form onSubmit={handleCreateWorld} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '4px' }}>
              世界名称
            </label>
            <input
              autoFocus
              required
              value={newWorldName}
              onChange={(e) => setNewWorldName(e.target.value)}
              placeholder="例如：提瓦特、中土大陆、银河联邦…"
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '4px' }}>
              题材类型
            </label>
            <select
              value={newWorldGenre}
              onChange={(e) => setNewWorldGenre(e.target.value)}
              style={{
                width: '100%',
                padding: '8px 10px',
                fontSize: '13px',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-default)',
                background: 'var(--bg-app)',
                color: 'var(--text-primary)',
                outline: 'none',
              }}
            >
              {WORLD_GENRE_CATEGORIES.map((cat) => (
                <optgroup key={cat} label={cat}>
                  {WORLD_GENRES.filter((g) => g.category === cat).map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.label}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>

          {newWorldGenre === 'Custom' && (
            <div>
              <label style={{ display: 'block', fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                输入自定义题材名称
              </label>
              <input
                required
                value={customGenreText}
                onChange={(e) => setCustomGenreText(e.target.value)}
                placeholder="例如：赛博修仙、蒸汽克苏鲁、末日机甲…"
              />
            </div>
          )}

          {/* 题材描述与核心设定建议卡片 */}
          {(() => {
            const currentInfo = getGenreInfo(newWorldGenre);
            return (
              <div
                style={{
                  background: 'var(--bg-app)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-md)',
                  padding: '10px 12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12.5px', fontWeight: 600, color: 'var(--text-primary)' }}>
                  <span>{currentInfo.label}</span>
                </div>
                <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  {currentInfo.description}
                </div>
                {currentInfo.suggestedFocus.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '2px' }}>
                    {currentInfo.suggestedFocus.map((tag) => (
                      <span
                        key={tag}
                        style={{
                          fontSize: '10px',
                          padding: '1px 6px',
                          borderRadius: '10px',
                          background: 'var(--bg-surface)',
                          border: '1px solid var(--border-subtle)',
                          color: 'var(--text-tertiary)',
                        }}
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}
        </form>
      </Modal>
    </aside>
  );
}
