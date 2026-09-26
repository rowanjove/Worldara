'use client';

import React, { useState, useEffect } from 'react';
import type { World } from '../../lib/types';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { api } from '../../lib/api';
import { getGenreInfo } from '../../lib/worldGenres';
import { useI18n } from '../../lib/i18n';
import {
  IconSearch,
  IconDownload,
  IconChevronDown,
  IconArchive,
  IconBook,
  IconFileText,
  IconGlobe,
  IconLock,
  IconUnlock,
  IconRefresh,
  IconSun,
  IconMoon,
  IconEye,
  IconPanelLeft,
} from '../ui/Icons';

interface TopNavbarProps {
  activeWorld: World | null;
  cursorTick: string;
  onUpdateCursor: (newTick: string) => Promise<void>;
  onOpenSearch: () => void;
  onToggleArchive: () => Promise<void>;
  onRefresh: () => Promise<void>;
  onOpenTutorial?: () => void;
  onOpenImport?: () => void;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
  onOpenWorldBibleExport?: () => void;
  onOpenWikiShowcase?: () => void;
  sidebarCollapsed?: boolean;
  onToggleSidebar?: () => void;
}

export function TopNavbar({
  activeWorld,
  cursorTick,
  onUpdateCursor,
  onOpenSearch,
  onToggleArchive,
  onRefresh,
  onOpenImport,
  theme,
  onToggleTheme,
  onOpenWorldBibleExport,
  onOpenWikiShowcase,
  sidebarCollapsed,
  onToggleSidebar,
}: TopNavbarProps) {
  const { locale, setLocale, t } = useI18n();
  const [tickInput, setTickInput] = useState(cursorTick);
  const [updatingTick, setUpdatingTick] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);

  useEffect(() => {
    setTickInput(cursorTick);
  }, [cursorTick]);

  async function handleTickSubmit(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!/^-?\d+$/.test(tickInput.trim())) return;
    setUpdatingTick(true);
    try {
      await onUpdateCursor(tickInput.trim());
    } finally {
      setUpdatingTick(false);
    }
  }

  async function adjustTick(delta: number) {
    if (!onUpdateCursor || updatingTick) return;
    const current = parseInt(tickInput, 10) || 0;
    const next = Math.max(0, current + delta).toString();
    setTickInput(next);
    try {
      setUpdatingTick(true);
      await onUpdateCursor(next);
    } catch {
      setTickInput(cursorTick);
    } finally {
      setUpdatingTick(false);
    }
  }

  if (!activeWorld) {
    return (
      <header className="topbar">
        <div style={{ color: 'var(--text-tertiary)', fontSize: '12px' }}>未选择世界</div>
      </header>
    );
  }

  const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/i.test(navigator.userAgent);

  return (
    <header className="topbar">
      <div className="topbar-left">
        {onToggleSidebar && sidebarCollapsed && (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onToggleSidebar}
            title="展开侧边导航"
            style={{ padding: '6px 8px', color: 'var(--text-secondary)', flexShrink: 0 }}
          >
            <IconPanelLeft size={16} />
          </button>
        )}
        <div className="world-title-badge">
          <span className="world-title" title={activeWorld.name}>{activeWorld.name}</span>
          <span className="topbar-hide-sm" style={{ flexShrink: 0 }}>
            {(() => {
              const info = getGenreInfo(activeWorld.genre);
              return (
                <Badge variant="neutral" size="sm" title={`${info.label}: ${info.description}`}>
                  <span>{info.label}</span>
                </Badge>
              );
            })()}
          </span>
          {activeWorld.archivedAt && (
            <span style={{ flexShrink: 0 }}>
              <Badge variant="archived" size="sm">
                只读
              </Badge>
            </span>
          )}
        </div>
      </div>

      <div className="topbar-center">
        {/* 时间游标控制器 - 现代时空胶囊设计 */}
        <form onSubmit={handleTickSubmit} className="time-cursor-widget" style={{ position: 'relative' }} title="世界时间刻度 (Tick)：以整数刻度标记世界演变，切换时刻可查看历史快照">
          <div className="time-cursor-badge">
            <span style={{ fontSize: '11px' }}>⏳</span>
            <span>TICK</span>
          </div>

          <div className="time-cursor-step-group">
            <button
              type="button"
              className="time-cursor-btn time-cursor-step-large"
              onClick={() => adjustTick(-10)}
              title="倒退 10 个时间刻 (-10)"
            >
              «10
            </button>
            <button
              type="button"
              className="time-cursor-btn"
              onClick={() => adjustTick(-1)}
              title="倒退 1 个时间刻 (-1)"
            >
              ‹1
            </button>
          </div>

          <div className="time-cursor-input-wrap">
            <input
              className="time-cursor-input"
              value={tickInput}
              onChange={(e) => setTickInput(e.target.value)}
              disabled={Boolean(activeWorld.archivedAt)}
              title="世界当前时间刻度 Tick（按 Enter 确认跃迁）"
              placeholder="0"
            />
          </div>

          <div className="time-cursor-step-group">
            <button
              type="button"
              className="time-cursor-btn"
              onClick={() => adjustTick(1)}
              title="推进 1 个时间刻 (+1)"
            >
              1›
            </button>
            <button
              type="button"
              className="time-cursor-btn time-cursor-step-large"
              onClick={() => adjustTick(10)}
              title="推进 10 个时间刻 (+10)"
            >
              10»
            </button>
          </div>

          {tickInput !== cursorTick && (
            <button
              type="submit"
              disabled={updatingTick}
              className="time-cursor-commit"
              title="确认跳转至该时间刻"
              style={{
                position: 'absolute',
                left: '100%',
                marginLeft: '6px',
                zIndex: 10,
              }}
            >
              {updatingTick ? '...' : '跃迁 ↵'}
            </button>
          )}
        </form>
      </div>

      <div className="topbar-right">
        {/* 全局搜索按钮 */}
        <button
          type="button"
          className="btn btn-secondary btn-sm topbar-search-btn"
          onClick={onOpenSearch}
          title={isMac ? "全局检索 (⌘K)" : "全局检索 (Ctrl+K)"}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)', padding: '0 8px', height: '32px', flexShrink: 1, minWidth: '32px' }}
        >
          <IconSearch size={14} style={{ flexShrink: 0 }} />
          <span className="topbar-search-full">搜索事实与实体…</span>
          <span className="topbar-search-short">搜索…</span>
          <kbd
            className="topbar-hide-sm topbar-search-kbd"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              height: '18px',
              lineHeight: 1,
              fontSize: '10px',
              fontWeight: 600,
              padding: '0 5px',
              borderRadius: '3px',
              background: 'var(--bg-app)',
              border: '1px solid var(--border-default)',
              fontFamily: 'var(--font-mono)',
              color: 'var(--text-tertiary)',
              letterSpacing: '0.02em',
              verticalAlign: 'middle',
              whiteSpace: 'nowrap',
              flexShrink: 0,
            }}
          >
            {isMac ? '⌘K' : 'Ctrl K'}
          </kbd>
        </button>

        {/* 导出下拉面板 */}
        <div style={{ position: 'relative', flexShrink: 0 }}>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setExportOpen(!exportOpen)}
            icon={<IconDownload size={14} />}
            title="导出数据"
            style={{ height: '32px' }}
          >
            <span className="topbar-btn-text-hide-lg">导出</span>
            <IconChevronDown size={11} style={{ marginLeft: '2px', opacity: 0.7 }} />
          </Button>

          {exportOpen && (
            <div
              style={{
                position: 'absolute',
                top: '100%',
                right: 0,
                marginTop: '6px',
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-md)',
                boxShadow: '0 12px 36px rgba(0,0,0,0.55)',
                minWidth: '220px',
                padding: '6px',
                zIndex: 100,
                display: 'flex',
                flexDirection: 'column',
                gap: '2px',
              }}
              onMouseLeave={() => setExportOpen(false)}
            >
              {onOpenWorldBibleExport && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{
                    justifyContent: 'flex-start',
                    gap: '10px',
                    padding: '8px 12px',
                    fontSize: '13px',
                    color: 'var(--canon-gold)',
                    fontWeight: 600,
                    background: 'rgba(212, 175, 55, 0.08)',
                    borderRadius: '4px',
                    border: '1px solid rgba(212, 175, 55, 0.25)',
                    marginBottom: '4px',
                    cursor: 'pointer',
                  }}
                  onClick={() => {
                    setExportOpen(false);
                    onOpenWorldBibleExport();
                  }}
                >
                  <IconBook size={15} />
                  <span>设定集导出 (World Bible)</span>
                </button>
              )}
              <a
                href={api.getExportUrl(activeWorld.id, 'zip')}
                target="_blank"
                rel="noreferrer"
                className="btn btn-ghost btn-sm"
                style={{ justifyContent: 'flex-start', gap: '10px', padding: '7px 12px', fontSize: '13px' }}
              >
                <IconArchive size={15} style={{ color: 'var(--accent)' }} />
                <span>完整离线归档 (.zip)</span>
              </a>
              <a
                href={api.getExportUrl(activeWorld.id, 'obsidian.zip')}
                target="_blank"
                rel="noreferrer"
                className="btn btn-ghost btn-sm"
                style={{ justifyContent: 'flex-start', gap: '10px', padding: '7px 12px', fontSize: '13px' }}
              >
                <IconBook size={15} style={{ color: '#c084fc' }} />
                <span>Obsidian 知识库 (.zip)</span>
              </a>
              <a
                href={api.getExportUrl(activeWorld.id, 'md')}
                target="_blank"
                rel="noreferrer"
                className="btn btn-ghost btn-sm"
                style={{ justifyContent: 'flex-start', gap: '10px', padding: '7px 12px', fontSize: '13px' }}
              >
                <IconFileText size={15} style={{ color: 'var(--text-secondary)' }} />
                <span>Markdown 设定集 (.md)</span>
              </a>
              <a
                href={api.getExportUrl(activeWorld.id, 'geojson')}
                target="_blank"
                rel="noreferrer"
                className="btn btn-ghost btn-sm"
                style={{ justifyContent: 'flex-start', gap: '10px', padding: '7px 12px', fontSize: '13px' }}
              >
                <IconGlobe size={15} style={{ color: 'var(--canon-gold)' }} />
                <span>GeoJSON 地理图层 (.json)</span>
              </a>
            </div>
          )}
        </div>

        {/* 公开维基视图 */}
        {onOpenWikiShowcase && (
          <Button
            variant="secondary"
            size="sm"
            onClick={onOpenWikiShowcase}
            icon={<IconEye size={14} style={{ color: 'var(--text-secondary)' }} />}
            title="打开公开只读维基页面"
            style={{ height: '32px', flexShrink: 0 }}
          >
            <span className="topbar-btn-text-hide-lg">公开维基</span>
          </Button>
        )}

        {/* 导入世界数据包 */}
        {onOpenImport && (
          <Button
            variant="secondary"
            size="sm"
            onClick={onOpenImport}
            icon={<IconDownload size={14} style={{ transform: 'rotate(180deg)' }} />}
            title="导入世界数据包 (.zip / .json)"
            style={{ height: '32px', flexShrink: 0 }}
          >
            <span className="topbar-btn-text-hide-lg">导入</span>
          </Button>
        )}

        {/* 归档切换 */}
        <Button
          variant={activeWorld.archivedAt ? 'secondary' : 'ghost'}
          size="sm"
          onClick={onToggleArchive}
          icon={activeWorld.archivedAt ? <IconUnlock size={14} /> : <IconLock size={14} />}
          title={activeWorld.archivedAt ? '恢复世界为可编辑状态' : '将世界归档为只读模式'}
          style={{ height: '32px', flexShrink: 0 }}
        >
          <span className="topbar-btn-text-hide-lg">{activeWorld.archivedAt ? '恢复编辑' : '归档'}</span>
        </Button>

        {/* 手动刷新 */}
        <Button
          variant="ghost"
          size="sm"
          onClick={onRefresh}
          title="刷新最新数据"
          style={{ width: '32px', height: '32px', padding: 0, flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
        >
          <IconRefresh size={14} />
        </Button>

        {/* 语言切换 */}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setLocale(locale === 'zh-CN' ? 'en-US' : 'zh-CN')}
          title={locale === 'zh-CN' ? 'Switch to English' : '切换为简体中文'}
          style={{ height: '32px', padding: '0 8px', flexShrink: 0, fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)' }}
        >
          {locale === 'zh-CN' ? 'EN' : '中文'}
        </Button>

        {/* 主题切换（默认浅色，不随系统） */}
        {onToggleTheme && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onToggleTheme}
            title={theme === 'dark' ? '当前为深色模式，点击切换为浅色模式' : '当前为浅色模式，点击切换为深色模式'}
            icon={theme === 'dark' ? <IconSun size={15} /> : <IconMoon size={15} />}
            style={{ width: '32px', height: '32px', padding: 0, flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
          />
        )}
      </div>
    </header>
  );
}
