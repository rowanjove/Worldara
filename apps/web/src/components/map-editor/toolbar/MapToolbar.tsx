'use client';

import React from 'react';
import type { ToolType, SaveStatus, ViewportState } from '../types';
import type { MapSettings, MapElement, Entity, WorldMap } from '../../../lib/types';
import { Button } from '../../ui/Button';
import { Modal } from '../../ui/Modal';
import { IconEraser } from '../../ui/Icons';

interface MapToolbarProps {
  mapName: string;
  maps?: WorldMap[] | undefined;
  activeMapId?: string | undefined;
  onSelectMap?: ((mapId: string) => void) | undefined;
  onDeleteMap?: ((mapId: string) => Promise<void>) | undefined;
  onOpenAiFeature?: (() => void) | undefined;
  currentTool: ToolType;
  saveStatus: SaveStatus;
  canUndo: boolean;
  canRedo: boolean;
  viewport: ViewportState;
  settings: MapSettings;
  elements?: MapElement[] | undefined;
  entities?: Entity[] | undefined;
  showLeftSidebar?: boolean;
  onToggleLeftSidebar?: () => void;
  showRightPanel?: boolean;
  onToggleRightPanel?: () => void;
  onSelectTool: (tool: ToolType) => void;
  onUndo: () => void;
  onRedo: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onZoomReset: () => void;
  onFitScreen: () => void;
  onToggleGrid: () => void;
  onToggleSnap: () => void;
  onOpenGridGenerator: () => void;
  onOpenNewMap: () => void;
  onFocusElement?: ((elementId: string) => void) | undefined;
  brushRadius?: number | undefined;
  onSelectBrushRadius?: ((radius: number) => void) | undefined;
}

const TOOLS: Array<{ type: ToolType; label: string; shortcut: string; icon: React.ReactNode }> = [
  { type: 'select', label: '选择要素', shortcut: 'V', icon: '↖' },
  { type: 'hand', label: '平移画布', shortcut: 'H', icon: '✋' },
  { type: 'tile', label: '放置地块', shortcut: 'B', icon: '⬡' },
  { type: 'brush', label: '笔刷涂抹', shortcut: 'Shift+B', icon: '🖌' },
  { type: 'eraser', label: '橡皮擦除', shortcut: 'E', icon: <IconEraser size={14} /> },
  { type: 'text', label: '文字标注', shortcut: 'T', icon: 'T' },
  { type: 'shape', label: '几何图形', shortcut: 'S', icon: '▢' },
  { type: 'image', label: '图片图章', shortcut: 'I', icon: '🖼' },
  { type: 'marker', label: '关键地标', shortcut: 'M', icon: '📍' },
  { type: 'region', label: '势力区域', shortcut: 'R', icon: '⬟' },
  { type: 'path', label: '道路航线', shortcut: 'P', icon: '〰' },
];

export const MapToolbar: React.FC<MapToolbarProps> = ({
  mapName,
  maps,
  activeMapId,
  onSelectMap,
  onDeleteMap,
  onOpenAiFeature,
  currentTool,
  saveStatus,
  canUndo,
  canRedo,
  viewport,
  settings,
  elements,
  entities,
  showLeftSidebar,
  onToggleLeftSidebar,
  showRightPanel,
  onToggleRightPanel,
  onSelectTool,
  onUndo,
  onRedo,
  onZoomIn,
  onZoomOut,
  onZoomReset,
  onFitScreen,
  onToggleGrid,
  onToggleSnap,
  onOpenGridGenerator,
  onOpenNewMap,
  onFocusElement,
  brushRadius,
  onSelectBrushRadius,
}) => {
  const [searchQuery, setSearchQuery] = React.useState('');
  const [isSearchOpen, setIsSearchOpen] = React.useState(false);

  // 地图选择与删除管理状态
  const [isMapMenuOpen, setIsMapMenuOpen] = React.useState(false);
  const [mapToDelete, setMapToDelete] = React.useState<WorldMap | null>(null);
  const [isDeleting, setIsDeleting] = React.useState(false);
  const mapMenuRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (mapMenuRef.current && !mapMenuRef.current.contains(e.target as Node)) {
        setIsMapMenuOpen(false);
      }
    }
    if (isMapMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isMapMenuOpen]);

  const searchResults = React.useMemo(() => {
    if (!searchQuery.trim() || !elements) return [];
    const q = searchQuery.toLowerCase();
    const entityMap = new Map((entities || []).map((e) => [e.id, e]));

    return elements
      .filter((el) => {
        const label = (el.data.label as string) || '';
        const text = (el.data.text as string) || '';
        const name = (el.data.name as string) || '';
        const ent = el.entityId ? entityMap.get(el.entityId) : undefined;
        return (
          label.toLowerCase().includes(q) ||
          text.toLowerCase().includes(q) ||
          name.toLowerCase().includes(q) ||
          (ent && ent.name.toLowerCase().includes(q))
        );
      })
      .slice(0, 8);
  }, [searchQuery, elements, entities]);

  return (
    <div
      style={{
        height: '46px',
        minHeight: '46px',
        background: 'var(--bg-surface)',
        borderBottom: '1px solid var(--border-default)',
        padding: '0 12px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
        userSelect: 'none',
        whiteSpace: 'nowrap',
        overflow: 'visible',
        position: 'relative',
        zIndex: 50,
      }}
    >
      {/* 左区：侧边栏切换 + 地图选择/名称 + 新建地图 + AI地标 */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
        {onToggleLeftSidebar && (
          <button
            type="button"
            onClick={onToggleLeftSidebar}
            title={showLeftSidebar ? '收起工具箱侧栏 (快捷键 [)' : '展开工具箱侧栏 (快捷键 [)'}
            style={{
              width: '30px',
              height: '28px',
              padding: 0,
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border-default)',
              background: showLeftSidebar ? 'var(--bg-surface-active)' : 'transparent',
              color: showLeftSidebar ? 'var(--canon-gold)' : 'var(--text-secondary)',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <span style={{ fontSize: '16px', lineHeight: 1 }}>◧</span>
          </button>
        )}

        {/* 地图切换与管理下拉 */}
        <div ref={mapMenuRef} style={{ position: 'relative' }}>
          <button
            type="button"
            onClick={() => setIsMapMenuOpen((prev) => !prev)}
            style={{
              padding: '4px 10px',
              fontSize: '12.5px',
              fontWeight: 600,
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border-default)',
              background: isMapMenuOpen ? 'var(--bg-surface-active)' : 'var(--bg-surface)',
              color: 'var(--text-primary)',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              maxWidth: '190px',
              transition: 'all 0.12s ease',
            }}
            title="点击切换地图或查看地图清单"
          >
            <span style={{ fontSize: '13px' }}>🗺️</span>
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {mapName || '主地图'}
            </span>
            {maps && maps.length > 1 && (
              <span
                style={{
                  fontSize: '10px',
                  padding: '1px 5px',
                  borderRadius: '10px',
                  background: 'var(--bg-app)',
                  color: 'var(--text-tertiary)',
                  fontWeight: 500,
                }}
              >
                {maps.length}
              </span>
            )}
            <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', marginLeft: '2px' }}>▾</span>
          </button>

          {/* 地图管理下拉面板 */}
          {isMapMenuOpen && (
            <div
              style={{
                position: 'absolute',
                top: '100%',
                left: 0,
                marginTop: '6px',
                minWidth: '250px',
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-md)',
                boxShadow: '0 12px 36px rgba(0,0,0,0.45)',
                padding: '6px',
                zIndex: 70,
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
              }}
            >
              <div
                style={{
                  padding: '4px 8px',
                  fontSize: '11px',
                  color: 'var(--text-tertiary)',
                  fontWeight: 600,
                  borderBottom: '1px solid var(--border-subtle)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <span>世界地图库</span>
                <span>共 {maps?.length || 1} 张</span>
              </div>

              <div style={{ maxHeight: '240px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                {(maps && maps.length > 0
                  ? maps
                  : [{ id: activeMapId || 'main', name: mapName || '主地图', width: 1200, height: 800 } as WorldMap]
                ).map((m) => {
                  const isActive = m.id === activeMapId;
                  return (
                    <div
                      key={m.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '6px 8px',
                        borderRadius: 'var(--radius-sm)',
                        background: isActive ? 'var(--bg-app)' : 'transparent',
                        border: isActive ? '1px solid var(--border-subtle)' : '1px solid transparent',
                        cursor: 'pointer',
                        transition: 'background 0.12s ease',
                      }}
                      onClick={() => {
                        onSelectMap?.(m.id);
                        setIsMapMenuOpen(false);
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flex: 1 }}>
                        <span style={{ fontSize: '13px' }}>{isActive ? '📍' : '🗺️'}</span>
                        <div style={{ minWidth: 0 }}>
                          <div
                            style={{
                              fontSize: '12px',
                              fontWeight: isActive ? 600 : 500,
                              color: isActive ? 'var(--canon-gold)' : 'var(--text-primary)',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {m.name}
                          </div>
                          <div style={{ fontSize: '10px', color: 'var(--text-tertiary)' }}>
                            {m.width} × {m.height} 像素
                          </div>
                        </div>
                      </div>

                      {onDeleteMap && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setMapToDelete(m);
                            setIsMapMenuOpen(false);
                          }}
                          title={`删除地图「${m.name}」`}
                          style={{
                            border: 'none',
                            background: 'transparent',
                            color: 'var(--text-tertiary)',
                            cursor: 'pointer',
                            padding: '4px',
                            borderRadius: 'var(--radius-sm)',
                            fontSize: '12px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                          onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--danger)')}
                          onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-tertiary)')}
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '4px', marginTop: '2px' }}>
                <button
                  type="button"
                  onClick={() => {
                    setIsMapMenuOpen(false);
                    onOpenNewMap();
                  }}
                  className="btn btn-ghost btn-sm"
                  style={{
                    width: '100%',
                    justifyContent: 'center',
                    fontSize: '12px',
                    color: 'var(--accent)',
                    padding: '6px',
                    gap: '4px',
                  }}
                >
                  <span>+</span>
                  <span>新建地图画布</span>
                </button>
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenNewMap}
          className="btn btn-secondary btn-sm"
          style={{ padding: '3px 8px', fontSize: '11.5px', height: '28px' }}
          title="新建地图画布"
        >
          + 新建地图
        </button>

        {onOpenAiFeature && (
          <button
            type="button"
            onClick={onOpenAiFeature}
            className="btn btn-secondary btn-sm"
            style={{ padding: '3px 8px', fontSize: '11.5px', height: '28px', color: 'var(--accent)' }}
            title="AI 智能地标建议与生成"
          >
            ✨ AI地标
          </button>
        )}

        <button
          type="button"
          onClick={onOpenGridGenerator}
          className="btn btn-secondary btn-sm"
          style={{ padding: '3px 8px', fontSize: '11.5px', height: '28px' }}
          title="批量铺设整张地图的基础地块网格"
        >
          ▦ 批量地块
        </button>
      </div>

      {/* 中区：核心制图工具箱 (纯图标，防挤压变形) */}
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          background: 'var(--bg-app)',
          padding: '3px',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--border-default)',
          gap: '2px',
          flexShrink: 0,
        }}
      >
        {TOOLS.map((t) => {
          const isActive = currentTool === t.type;
          return (
            <button
              key={t.type}
              type="button"
              onClick={() => onSelectTool(t.type)}
              title={`${t.label} [快捷键: ${t.shortcut}]`}
              style={{
                width: '30px',
                height: '30px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 'var(--radius-sm)',
                border: 'none',
                cursor: 'pointer',
                background: isActive ? 'var(--canon-gold)' : 'transparent',
                color: isActive ? '#ffffff' : 'var(--text-secondary)',
                fontWeight: isActive ? 700 : 500,
                fontSize: '13.5px',
                transition: 'all 0.12s ease',
                boxShadow: isActive ? '0 1px 3px rgba(0,0,0,0.2)' : 'none',
              }}
            >
              {t.icon}
            </button>
          );
        })}

        {/* 顶部笔刷涂抹范围调节器 */}
        {currentTool === 'brush' && onSelectBrushRadius && (
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '2px',
              paddingLeft: '6px',
              marginLeft: '4px',
              borderLeft: '1px solid var(--border-subtle)',
            }}
          >
            <span style={{ fontSize: '11px', color: 'var(--canon-gold)', fontWeight: 600, marginRight: '2px' }}>
              范围:
            </span>
            {[
              { r: 1, label: '1格' },
              { r: 3, label: '3格' },
              { r: 5, label: '5格' },
              { r: 7, label: '7格' },
            ].map(({ r, label }) => (
              <button
                key={r}
                type="button"
                onClick={() => onSelectBrushRadius(r)}
                style={{
                  padding: '2px 6px',
                  fontSize: '11px',
                  borderRadius: 'var(--radius-sm)',
                  border: 'none',
                  cursor: 'pointer',
                  background: (brushRadius ?? 1) === r ? 'var(--canon-gold)' : 'transparent',
                  color: (brushRadius ?? 1) === r ? '#ffffff' : 'var(--text-secondary)',
                  fontWeight: (brushRadius ?? 1) === r ? 700 : 500,
                  transition: 'all 0.1s ease',
                }}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 右区：搜索、视口与辅助开关 */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
        {/* 快速定位搜索 */}
        <div style={{ position: 'relative', width: '130px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              background: 'var(--bg-app)',
              padding: '2px 8px',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border-default)',
              fontSize: '12px',
            }}
          >
            <span style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginRight: '4px' }}>🔍</span>
            <input
              type="text"
              placeholder="定位要素…"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setIsSearchOpen(true);
              }}
              onFocus={() => setIsSearchOpen(true)}
              style={{
                width: '100%',
                background: 'transparent',
                border: 'none',
                color: 'var(--text-primary)',
                fontSize: '11.5px',
                padding: '2px 0',
                outline: 'none',
                boxShadow: 'none',
              }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setIsSearchOpen(false);
                }}
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: 'var(--text-tertiary)',
                  cursor: 'pointer',
                  fontSize: '10px',
                  padding: '0 2px',
                }}
              >
                ✕
              </button>
            )}
          </div>

          {/* 搜索结果下拉 */}
          {isSearchOpen && searchResults.length > 0 && (
            <div
              style={{
                position: 'absolute',
                top: '100%',
                right: 0,
                marginTop: '4px',
                width: '200px',
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-md)',
                boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
                padding: '4px',
                zIndex: 60,
                maxHeight: '220px',
                overflowY: 'auto',
              }}
            >
              {searchResults.map((el) => {
                const label = (el.data.label as string) || (el.data.text as string) || (el.data.name as string) || el.type;
                return (
                  <button
                    key={el.id}
                    type="button"
                    onClick={() => {
                      onFocusElement?.(el.id);
                      setIsSearchOpen(false);
                      setSearchQuery('');
                    }}
                    style={{
                      width: '100%',
                      padding: '6px 8px',
                      textAlign: 'left',
                      background: 'transparent',
                      border: 'none',
                      borderRadius: 'var(--radius-sm)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontSize: '11.5px',
                      color: 'var(--text-primary)',
                      cursor: 'pointer',
                    }}
                  >
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{label}</span>
                    <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', fontFamily: 'var(--font-mono)' }}>
                      {el.type}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* 撤销 / 重做 */}
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            background: 'var(--bg-app)',
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--border-default)',
          }}
        >
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            title="撤销 (Ctrl+Z)"
            style={{
              padding: '4px 8px',
              fontSize: '12px',
              border: 'none',
              background: 'transparent',
              color: canUndo ? 'var(--text-primary)' : 'var(--text-tertiary)',
              cursor: canUndo ? 'pointer' : 'not-allowed',
            }}
          >
            ↩
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            title="重做 (Ctrl+Y / Ctrl+Shift+Z)"
            style={{
              padding: '4px 8px',
              fontSize: '12px',
              border: 'none',
              borderLeft: '1px solid var(--border-subtle)',
              background: 'transparent',
              color: canRedo ? 'var(--text-primary)' : 'var(--text-tertiary)',
              cursor: canRedo ? 'pointer' : 'not-allowed',
            }}
          >
            ↪
          </button>
        </div>

        {/* 缩放控制器 */}
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            background: 'var(--bg-app)',
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--border-default)',
            fontSize: '12px',
          }}
        >
          <button
            type="button"
            onClick={onZoomOut}
            title="缩小 (-)"
            style={{
              padding: '4px 6px',
              border: 'none',
              background: 'transparent',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
            }}
          >
            −
          </button>
          <button
            type="button"
            onClick={onZoomReset}
            title="点击还原 100%"
            style={{
              padding: '4px 6px',
              border: 'none',
              background: 'transparent',
              fontFamily: 'var(--font-mono)',
              fontSize: '11px',
              color: 'var(--text-primary)',
              cursor: 'pointer',
            }}
          >
            {Math.round(viewport.zoom * 100)}%
          </button>
          <button
            type="button"
            onClick={onZoomIn}
            title="放大 (+)"
            style={{
              padding: '4px 6px',
              border: 'none',
              background: 'transparent',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
            }}
          >
            +
          </button>
          <button
            type="button"
            onClick={onFitScreen}
            title="适应视口全景"
            style={{
              padding: '4px 6px',
              border: 'none',
              borderLeft: '1px solid var(--border-subtle)',
              background: 'transparent',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
            }}
          >
            ⛶
          </button>
        </div>

        {/* 网格与吸附开关 */}
        <div style={{ display: 'inline-flex', gap: '4px' }}>
          <button
            type="button"
            onClick={onToggleGrid}
            title="显示/隐藏坐标网格"
            style={{
              padding: '4px 8px',
              fontSize: '11.5px',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid',
              borderColor: settings.grid.enabled ? 'var(--canon-gold)' : 'var(--border-default)',
              background: settings.grid.enabled ? 'var(--bg-surface-active)' : 'transparent',
              color: settings.grid.enabled ? 'var(--canon-gold)' : 'var(--text-tertiary)',
              cursor: 'pointer',
              fontWeight: settings.grid.enabled ? 600 : 400,
            }}
          >
            网格
          </button>
          <button
            type="button"
            onClick={onToggleSnap}
            title="启用/关闭网格磁吸"
            style={{
              padding: '4px 8px',
              fontSize: '11.5px',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid',
              borderColor: settings.snap.grid ? 'var(--canon-gold)' : 'var(--border-default)',
              background: settings.snap.grid ? 'var(--bg-surface-active)' : 'transparent',
              color: settings.snap.grid ? 'var(--canon-gold)' : 'var(--text-tertiary)',
              cursor: 'pointer',
              fontWeight: settings.snap.grid ? 600 : 400,
            }}
          >
            吸附
          </button>
        </div>

        {/* 右侧属性栏切换开关 */}
        {onToggleRightPanel && (
          <button
            type="button"
            onClick={onToggleRightPanel}
            title={showRightPanel ? '收起属性面板 (快捷键 ])' : '展开属性面板 (快捷键 ])'}
            style={{
              padding: '5px 8px',
              fontSize: '12px',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border-default)',
              background: showRightPanel ? 'var(--bg-surface-active)' : 'transparent',
              color: showRightPanel ? 'var(--canon-gold)' : 'var(--text-secondary)',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <span style={{ fontSize: '11px' }}>属性</span>
            <span>◨</span>
          </button>
        )}

        {/* 保存状态 */}
        <div style={{ fontSize: '11.5px', paddingLeft: '2px' }}>
          {saveStatus === 'saving' && (
            <span style={{ color: 'var(--warning)', fontWeight: 600 }}>保存中…</span>
          )}
          {saveStatus === 'saved' && (
            <span style={{ color: '#10b981', fontWeight: 600 }}>✓ 已保存</span>
          )}
          {saveStatus === 'error' && (
            <span style={{ color: 'var(--danger)', fontWeight: 600 }}>! 保存失败</span>
          )}
        </div>
      </div>

      {/* 删除地图确认弹窗 */}
      <Modal
        isOpen={Boolean(mapToDelete)}
        onClose={() => setMapToDelete(null)}
        title="确认删除地图"
        footer={
          <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setMapToDelete(null)}
              disabled={isDeleting}
            >
              取消
            </Button>
            <Button
              variant="danger"
              size="sm"
              loading={isDeleting}
              onClick={async () => {
                if (!mapToDelete || !onDeleteMap) return;
                setIsDeleting(true);
                try {
                  await onDeleteMap(mapToDelete.id);
                  setMapToDelete(null);
                } finally {
                  setIsDeleting(false);
                }
              }}
            >
              确认彻底删除
            </Button>
          </div>
        }
      >
        <div style={{ padding: '6px 0', fontSize: '13px', lineHeight: 1.6, color: 'var(--text-secondary)' }}>
          <p>
            确定要删除地图 <strong style={{ color: 'var(--text-primary)' }}>「{mapToDelete?.name}」</strong> 吗？
          </p>
          <p style={{ marginTop: '8px', fontSize: '12px', color: 'var(--danger)' }}>
            ⚠️ 该操作不可逆，地图中包含的所有网格地块、势力图层与地标实体标注都将被彻底移除。
          </p>
        </div>
      </Modal>
    </div>
  );
};
