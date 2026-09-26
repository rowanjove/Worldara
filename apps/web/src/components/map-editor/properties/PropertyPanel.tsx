'use client';

import React from 'react';
import type {
  WorldMap,
  MapElement,
  MapSettings,
  MapCategory,
  Entity,
  RegionHalo,
} from '../../../lib/types';

interface PropertyPanelProps {
  map: WorldMap;
  selectedElements: MapElement[];
  settings: MapSettings;
  categories: MapCategory[];
  entities: Entity[];
  isEditingVertices?: boolean | undefined;
  onToggleEditVertices?: ((editing: boolean) => void) | undefined;
  onUpdateElement: (updated: MapElement) => void;
  onUpdateSettings: (settings: MapSettings) => void;
  onDeleteSelected: () => void;
  onDuplicateSelected: () => void;
  onOpenEntityDetail?: ((entityId: string) => void) | undefined;
  onClose?: (() => void) | undefined;
}

const ELEMENT_TITLES: Record<string, string> = {
  select: '要素',
  tile: '地块',
  brush: '涂抹',
  text: '文字',
  shape: '形状',
  image: '图章',
  marker: '地标',
  region: '区域',
  path: '路径',
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '4px 8px',
  borderRadius: 'var(--radius-sm)',
  border: '1px solid var(--border-default)',
  background: 'var(--bg-input)',
  color: 'var(--text-primary)',
  fontSize: '12px',
  outline: 'none',
};

const monoInputStyle: React.CSSProperties = {
  ...inputStyle,
  fontFamily: 'var(--font-mono)',
};

const labelStyle: React.CSSProperties = {
  fontSize: '11px',
  color: 'var(--text-secondary)',
  display: 'block',
  marginBottom: '2px',
};

const sectionTitleStyle: React.CSSProperties = {
  fontSize: '11.5px',
  fontWeight: 600,
  color: 'var(--text-primary)',
};

export const PropertyPanel: React.FC<PropertyPanelProps> = ({
  map,
  selectedElements,
  settings,
  categories,
  entities,
  isEditingVertices = false,
  onToggleEditVertices,
  onUpdateElement,
  onUpdateSettings,
  onDeleteSelected,
  onDuplicateSelected,
  onOpenEntityDetail,
  onClose,
}) => {
  const selectedElement = selectedElements[0];

  // 1. 无选中元素：展示画布与网格设定
  if (!selectedElement) {
    return (
      <div
        style={{
          width: '260px',
          maxWidth: '260px',
          height: '100%',
          background: 'var(--bg-surface)',
          borderLeft: '1px solid var(--border-default)',
          display: 'flex',
          flexDirection: 'column',
          userSelect: 'none',
          flexShrink: 0,
          fontSize: '12px',
          color: 'var(--text-primary)',
          overflowY: 'auto',
          padding: '12px',
          gap: '14px',
          boxSizing: 'border-box',
        }}
      >
        {/* Header */}
        <div
          style={{
            fontWeight: 600,
            fontSize: '12.5px',
            color: 'var(--text-primary)',
            borderBottom: '1px solid var(--border-subtle)',
            paddingBottom: '8px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ color: 'var(--canon-gold)' }}>⚙</span>
            <span>画布与网格设定</span>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="btn btn-ghost btn-sm"
              style={{ padding: '2px 6px', fontSize: '13px' }}
              title="收起属性面板 (快捷键 ])"
            >
              ✕
            </button>
          )}
        </div>

        {/* 画布尺寸 */}
        <div>
          <div style={{ ...sectionTitleStyle, marginBottom: '6px' }}>画布尺寸</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <div>
              <label style={labelStyle}>宽度 (W)</label>
              <input type="number" value={map.width} disabled style={{ ...monoInputStyle, opacity: 0.7 }} />
            </div>
            <div>
              <label style={labelStyle}>高度 (H)</label>
              <input type="number" value={map.height} disabled style={{ ...monoInputStyle, opacity: 0.7 }} />
            </div>
          </div>
        </div>

        {/* 背景底色 */}
        <div>
          <div style={{ ...sectionTitleStyle, marginBottom: '6px' }}>背景底色</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <input
              type="color"
              value={settings.backgroundColor === 'transparent' ? '#ffffff' : settings.backgroundColor}
              onChange={(e) => onUpdateSettings({ ...settings, backgroundColor: e.target.value })}
              style={{ width: '28px', height: '28px', padding: 0, border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', cursor: 'pointer', background: 'transparent' }}
            />
            <input
              type="text"
              value={settings.backgroundColor}
              onChange={(e) => onUpdateSettings({ ...settings, backgroundColor: e.target.value })}
              style={{ ...monoInputStyle, flex: 1 }}
            />
          </div>
        </div>

        {/* 网格系统 */}
        <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '10px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={sectionTitleStyle}>网格系统 (Grid)</span>
            <input
              type="checkbox"
              checked={settings.grid.enabled}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  grid: { ...settings.grid, enabled: e.target.checked },
                })
              }
              style={{ cursor: 'pointer' }}
            />
          </div>

          <div>
            <label style={labelStyle}>网格类型</label>
            <select
              value={settings.grid.type}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  grid: { ...settings.grid, type: e.target.value as MapSettings['grid']['type'] },
                })
              }
              style={inputStyle}
            >
              <option value="hex-flat">六边形 (平顶 Hex Flat)</option>
              <option value="hex-pointy">六边形 (尖顶 Hex Pointy)</option>
              <option value="square">正方形网格 (Square)</option>
              <option value="triangle">正三角形网格 (Triangle)</option>
              <option value="octagon">正八边形网格 (Octagon 4.8.8)</option>
            </select>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <div>
              <label style={labelStyle}>格径大小 (px)</label>
              <input
                type="number"
                min="10"
                max="200"
                value={settings.grid.size}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    grid: { ...settings.grid, size: Number(e.target.value) || 40 },
                  })
                }
                style={monoInputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>网格间距 (Gap)</label>
              <input
                type="number"
                min="0"
                max="50"
                value={settings.grid.gap}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    grid: { ...settings.grid, gap: Number(e.target.value) || 0 },
                  })
                }
                style={monoInputStyle}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <div>
              <label style={labelStyle}>X 偏移</label>
              <input
                type="number"
                value={settings.grid.offsetX}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    grid: { ...settings.grid, offsetX: Number(e.target.value) || 0 },
                  })
                }
                style={monoInputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>Y 偏移</label>
              <input
                type="number"
                value={settings.grid.offsetY}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    grid: { ...settings.grid, offsetY: Number(e.target.value) || 0 },
                  })
                }
                style={monoInputStyle}
              />
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <input
              type="color"
              value={settings.grid.color}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  grid: { ...settings.grid, color: e.target.value },
                })
              }
              style={{ width: '24px', height: '24px', padding: 0, border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', cursor: 'pointer', background: 'transparent' }}
            />
            <span style={{ fontSize: '11px', color: 'var(--text-secondary)', flex: 1 }}>线条透明度</span>
            <input
              type="range"
              min="0.1"
              max="1"
              step="0.05"
              value={settings.grid.opacity}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  grid: { ...settings.grid, opacity: Number(e.target.value) },
                })
              }
              style={{ width: '70px' }}
            />
          </div>
        </div>

        {/* 吸附选项 */}
        <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={sectionTitleStyle}>吸附机制 (Snapping)</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', background: 'var(--bg-app)', padding: '8px 10px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-default)' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '12px', color: 'var(--text-primary)', userSelect: 'none' }}>
              <input
                type="checkbox"
                checked={settings.snap.grid}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    snap: { ...settings.snap, grid: e.target.checked },
                  })
                }
              />
              <span style={{ whiteSpace: 'nowrap' }}>吸附到网格单元</span>
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '12px', color: 'var(--text-primary)', userSelect: 'none' }}>
              <input
                type="checkbox"
                checked={settings.snap.elements}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    snap: { ...settings.snap, elements: e.target.checked },
                  })
                }
              />
              <span style={{ whiteSpace: 'nowrap' }}>吸附到元素中心与边缘</span>
            </label>
          </div>
        </div>
      </div>
    );
  }

  // 2. 选中元素：展示该元素的具体属性
  const { id, type, transform, style, data, locked } = selectedElement;

  const handleChangeTransform = (patch: Partial<MapElement['transform']>) => {
    onUpdateElement({
      ...selectedElement,
      transform: {
        ...selectedElement.transform,
        ...patch,
      },
    });
  };

  const handleChangeStyle = (patch: Record<string, unknown>) => {
    onUpdateElement({
      ...selectedElement,
      style: {
        ...selectedElement.style,
        ...patch,
      },
    });
  };

  const handleChangeData = (patch: Record<string, unknown>) => {
    onUpdateElement({
      ...selectedElement,
      data: {
        ...selectedElement.data,
        ...patch,
      },
    });
  };

  const updatePoints = (newPoints: Array<{ x: number; y: number }>) => {
    if (newPoints.length === 0) return;
    const minX = Math.min(...newPoints.map((p) => p.x));
    const minY = Math.min(...newPoints.map((p) => p.y));
    const maxX = Math.max(...newPoints.map((p) => p.x));
    const maxY = Math.max(...newPoints.map((p) => p.y));
    onUpdateElement({
      ...selectedElement,
      transform: {
        ...selectedElement.transform,
        x: minX,
        y: minY,
        width: Math.max(10, maxX - minX),
        height: Math.max(10, maxY - minY),
      },
      data: {
        ...selectedElement.data,
        points: newPoints,
      },
    });
  };

  return (
    <div
      style={{
        width: '260px',
        maxWidth: '260px',
        height: '100%',
        background: 'var(--bg-surface)',
        borderLeft: '1px solid var(--border-default)',
        display: 'flex',
        flexDirection: 'column',
        userSelect: 'none',
        flexShrink: 0,
        fontSize: '12px',
        color: 'var(--text-primary)',
        overflowY: 'auto',
        padding: '12px',
        gap: '14px',
        boxSizing: 'border-box',
      }}
    >
      {/* Header */}
      <div
        style={{
          borderBottom: '1px solid var(--border-subtle)',
          paddingBottom: '8px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
          <span style={{ fontWeight: 600, fontSize: '12.5px', color: 'var(--text-primary)' }}>
            {ELEMENT_TITLES[type] || type} 属性
          </span>
          <span
            style={{
              fontSize: '10px',
              fontFamily: 'var(--font-mono)',
              padding: '1px 4px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--bg-app)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--text-tertiary)',
            }}
          >
            {selectedElements.length > 1 ? `已选 ${selectedElements.length} 项` : id.slice(-6)}
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <button
            onClick={() => onUpdateElement({ ...selectedElement, zIndex: (selectedElement.zIndex || 0) + 1 })}
            className="btn btn-ghost btn-sm"
            style={{ padding: '2px 5px', fontSize: '11px' }}
            title="上移一层"
          >
            ↑
          </button>
          <button
            onClick={() => onUpdateElement({ ...selectedElement, zIndex: Math.max(0, (selectedElement.zIndex || 0) - 1) })}
            className="btn btn-ghost btn-sm"
            style={{ padding: '2px 5px', fontSize: '11px' }}
            title="下移一层"
          >
            ↓
          </button>
          <button
            onClick={onDuplicateSelected}
            className="btn btn-ghost btn-sm"
            style={{ padding: '2px 5px', fontSize: '11px' }}
            title="复制 (Ctrl+D)"
          >
            📋
          </button>
          <button
            onClick={onDeleteSelected}
            className="btn btn-ghost btn-sm"
            style={{ padding: '2px 5px', fontSize: '11px', color: 'var(--danger)' }}
            title="删除 (Delete)"
          >
            🗑
          </button>
          {onClose && (
            <button
              onClick={onClose}
              className="btn btn-ghost btn-sm"
              style={{ padding: '2px 5px', fontSize: '13px' }}
              title="收起属性面板"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* 位置与尺寸 */}
      <div>
        <div style={{ ...sectionTitleStyle, marginBottom: '6px' }}>位置与尺寸 (Transform)</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
          <div>
            <label style={labelStyle}>X</label>
            <input
              type="number"
              value={Math.round(transform.x)}
              onChange={(e) => handleChangeTransform({ x: Number(e.target.value) || 0 })}
              style={monoInputStyle}
            />
          </div>
          <div>
            <label style={labelStyle}>Y</label>
            <input
              type="number"
              value={Math.round(transform.y)}
              onChange={(e) => handleChangeTransform({ y: Number(e.target.value) || 0 })}
              style={monoInputStyle}
            />
          </div>
          <div>
            <label style={labelStyle}>宽度 (W)</label>
            <input
              type="number"
              value={Math.round(transform.width ?? 60)}
              onChange={(e) => handleChangeTransform({ width: Math.max(5, Number(e.target.value) || 60) })}
              style={monoInputStyle}
            />
          </div>
          <div>
            <label style={labelStyle}>高度 (H)</label>
            <input
              type="number"
              value={Math.round(transform.height ?? 60)}
              onChange={(e) => handleChangeTransform({ height: Math.max(5, Number(e.target.value) || 60) })}
              style={monoInputStyle}
            />
          </div>
        </div>

        <div style={{ marginTop: '8px' }}>
          <label style={labelStyle}>旋转角度 ({transform.rotation ?? 0}°)</label>
          <input
            type="range"
            min="0"
            max="360"
            value={transform.rotation ?? 0}
            onChange={(e) => handleChangeTransform({ rotation: Number(e.target.value) || 0 })}
            style={{ width: '100%' }}
          />
        </div>
      </div>

      {/* 填充与描边 */}
      <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '10px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <div style={sectionTitleStyle}>外观样式 (Style)</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <input
            type="color"
            value={(style.fillColor as string) || '#3b82f6'}
            onChange={(e) => handleChangeStyle({ fillColor: e.target.value })}
            style={{ width: '24px', height: '24px', padding: 0, border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', cursor: 'pointer', background: 'transparent' }}
          />
          <span style={{ flex: 1, fontSize: '11.5px', color: 'var(--text-secondary)' }}>填充色与透明度</span>
          <input
            type="range"
            min="0.05"
            max="1"
            step="0.05"
            value={style.fillOpacity !== undefined ? Number(style.fillOpacity) : 1}
            onChange={(e) => handleChangeStyle({ fillOpacity: Number(e.target.value) })}
            style={{ width: '70px' }}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <input
            type="color"
            value={(style.strokeColor as string) || '#1d4ed8'}
            onChange={(e) => handleChangeStyle({ strokeColor: e.target.value })}
            style={{ width: '24px', height: '24px', padding: 0, border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', cursor: 'pointer', background: 'transparent' }}
          />
          <span style={{ flex: 1, fontSize: '11.5px', color: 'var(--text-secondary)' }}>描边边框</span>
          <input
            type="number"
            min="0"
            max="20"
            value={style.strokeWidth !== undefined ? Number(style.strokeWidth) : 2}
            onChange={(e) => handleChangeStyle({ strokeWidth: Number(e.target.value) || 0 })}
            style={{ ...monoInputStyle, width: '50px' }}
          />
        </div>

        <div>
          <label style={labelStyle}>描边线型</label>
          <select
            value={(style.strokeStyle as string) || 'solid'}
            onChange={(e) => handleChangeStyle({ strokeStyle: e.target.value })}
            style={inputStyle}
          >
            <option value="solid">实线 (Solid)</option>
            <option value="dashed">虚线 (Dashed)</option>
            <option value="dotted">点线 (Dotted)</option>
          </select>
        </div>
      </div>

      {/* 几何外形 (Shape / Tile) */}
      {(type === 'shape' || type === 'tile') && (
        <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '10px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <div style={sectionTitleStyle}>几何外形 (Shape)</div>
          <select
            value={type === 'shape' ? ((data.shapeType as string) || 'rect') : ((data.shape as string) || 'hexagon')}
            onChange={(e) => {
              if (type === 'shape') {
                handleChangeData({ shapeType: e.target.value });
              } else {
                handleChangeData({ shape: e.target.value });
              }
            }}
            style={inputStyle}
          >
            <option value="octagon">正八边形 (Octagon)</option>
            <option value="hexagon">正六边形 (Hexagon)</option>
            <option value="square">正方形 (Square)</option>
            <option value="rect">矩形 (Rect)</option>
            <option value="circle">圆形 (Circle)</option>
            <option value="triangle">三角形 (Triangle)</option>
          </select>
        </div>
      )}

      {/* 区域光晕 (Region Halo) */}
      {type === 'region' && (
        <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={sectionTitleStyle}>势力边缘光晕</span>
            <input
              type="checkbox"
              checked={Boolean((style.halo as RegionHalo)?.enabled)}
              onChange={(e) => {
                const currentHalo = (style.halo as RegionHalo) || {
                  color: (style.fillColor as string) || '#3b82f6',
                  width: 14,
                  blur: 16,
                  opacity: 0.6,
                  mode: 'outer',
                };
                handleChangeStyle({
                  halo: { ...currentHalo, enabled: e.target.checked },
                });
              }}
            />
          </div>
          {Boolean((style.halo as RegionHalo)?.enabled) && (
            <div style={{ background: 'var(--bg-app)', padding: '8px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-default)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <input
                  type="color"
                  value={(style.halo as RegionHalo).color || '#3b82f6'}
                  onChange={(e) => {
                    const h = style.halo as RegionHalo;
                    handleChangeStyle({ halo: { ...h, color: e.target.value } });
                  }}
                  style={{ width: '22px', height: '22px', padding: 0, border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)' }}
                />
                <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>光晕颜色</span>
              </div>
              <div>
                <label style={labelStyle}>光晕宽度: {(style.halo as RegionHalo).width || 14}px</label>
                <input
                  type="range"
                  min="2"
                  max="40"
                  value={(style.halo as RegionHalo).width || 14}
                  onChange={(e) => {
                    const h = style.halo as RegionHalo;
                    handleChangeStyle({ halo: { ...h, width: Number(e.target.value) } });
                  }}
                  style={{ width: '100%' }}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* 路径特征 (Path) */}
      {type === 'path' && (
        <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={sectionTitleStyle}>路径曲率与箭头</div>
          <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontSize: '11.5px', color: 'var(--text-secondary)' }}>
            <input
              type="checkbox"
              checked={Boolean(style.curve)}
              onChange={(e) => handleChangeStyle({ curve: e.target.checked })}
            />
            <span>平滑贝塞尔曲线</span>
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer', fontSize: '11px', color: 'var(--text-secondary)' }}>
              <input
                type="checkbox"
                checked={Boolean(style.arrowStart)}
                onChange={(e) => handleChangeStyle({ arrowStart: e.target.checked })}
              />
              <span>起点箭头</span>
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer', fontSize: '11px', color: 'var(--text-secondary)' }}>
              <input
                type="checkbox"
                checked={Boolean(style.arrowEnd ?? style.arrow ?? true)}
                onChange={(e) => handleChangeStyle({ arrowEnd: e.target.checked, arrow: e.target.checked })}
              />
              <span>终点箭头</span>
            </label>
          </div>
        </div>
      )}

      {/* 领土势力地块管理 (Region Tiles) */}
      {type === 'region' && Array.isArray(data.tiles) && (
        <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={sectionTitleStyle}>已选势力地块 ({data.tiles.length})</span>
            {data.tiles.length > 0 && (
              <button
                type="button"
                onClick={() => handleChangeData({ tiles: [] })}
                className="btn btn-ghost btn-sm"
                style={{ padding: '2px 6px', fontSize: '11px', color: 'var(--danger)' }}
                title="清空已选领地"
              >
                清空领土
              </button>
            )}
          </div>
          <div style={{ fontSize: '11.5px', color: 'var(--text-tertiary)', lineHeight: 1.5, background: 'var(--bg-app)', padding: '6px 8px', borderRadius: 'var(--radius-sm)' }}>
            💡 切换至顶部「势力区域」工具，在地图上点击任意地块即可直接增选或取消该势力的势力范围。
          </div>
        </div>
      )}

      {/* 顶点控制 (Path 或旧版自定义多边形区域) */}
      {(type === 'path' || (type === 'region' && !Array.isArray(data.tiles))) && (
        <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={sectionTitleStyle}>顶点控制 ({Array.isArray(data.points) ? (data.points as unknown[]).length : 0})</span>
            <button
              type="button"
              onClick={() => onToggleEditVertices?.(!isEditingVertices)}
              className={`btn btn-sm ${isEditingVertices ? 'btn-primary' : 'btn-secondary'}`}
              style={{ padding: '2px 8px', fontSize: '11px' }}
            >
              {isEditingVertices ? '✓ 完成' : '✏️ 调点'}
            </button>
          </div>
          {Array.isArray(data.points) && (
            <div style={{ maxHeight: '160px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '4px' }}>
              {(data.points as Array<{ x: number; y: number }>).map((pt, idx) => (
                <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'var(--bg-app)', padding: '3px 6px', borderRadius: 'var(--radius-sm)' }}>
                  <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', width: '16px', textAlign: 'center' }}>{idx + 1}</span>
                  <input
                    type="number"
                    value={Math.round(pt.x)}
                    onChange={(e) => {
                      const newPts = [...(data.points as Array<{ x: number; y: number }>)];
                      newPts[idx] = { ...newPts[idx]!, x: Number(e.target.value) || 0 };
                      updatePoints(newPts);
                    }}
                    style={{ ...monoInputStyle, padding: '2px 4px', fontSize: '11px', flex: 1 }}
                  />
                  <input
                    type="number"
                    value={Math.round(pt.y)}
                    onChange={(e) => {
                      const newPts = [...(data.points as Array<{ x: number; y: number }>)];
                      newPts[idx] = { ...newPts[idx]!, y: Number(e.target.value) || 0 };
                      updatePoints(newPts);
                    }}
                    style={{ ...monoInputStyle, padding: '2px 4px', fontSize: '11px', flex: 1 }}
                  />
                  <button
                    onClick={() => {
                      const pts = data.points as Array<{ x: number; y: number }>;
                      const minCount = type === 'region' ? 3 : 2;
                      if (pts.length > minCount) {
                        updatePoints(pts.filter((_, i) => i !== idx));
                      }
                    }}
                    disabled={(data.points as Array<{ x: number; y: number }>).length <= (type === 'region' ? 3 : 2)}
                    className="btn btn-ghost btn-sm"
                    style={{ padding: '0 4px', fontSize: '10px', color: 'var(--danger)' }}
                    title="删除"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 文本属性 (Text) */}
      {type === 'text' && (
        <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={sectionTitleStyle}>文本属性</div>
          <textarea
            value={(data.text as string) || ''}
            onChange={(e) => handleChangeData({ text: e.target.value })}
            rows={2}
            style={{ ...inputStyle, resize: 'vertical' }}
          />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <div>
              <label style={labelStyle}>字号</label>
              <input
                type="number"
                value={Number(style.fontSize) || 16}
                onChange={(e) => handleChangeStyle({ fontSize: Number(e.target.value) || 16 })}
                style={monoInputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>对齐</label>
              <select
                value={(style.align as string) || 'left'}
                onChange={(e) => handleChangeStyle({ align: e.target.value })}
                style={inputStyle}
              >
                <option value="left">左对齐</option>
                <option value="center">居中对齐</option>
                <option value="right">右对齐</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* 标记标签 (Marker) */}
      {type === 'marker' && (
        <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '10px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <div style={sectionTitleStyle}>标记地标名称</div>
          <input
            type="text"
            value={(data.label as string) || ''}
            onChange={(e) => handleChangeData({ label: e.target.value })}
            placeholder="地标名称..."
            style={inputStyle}
          />
        </div>
      )}

      {/* 实体绑定 */}
      <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '10px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={sectionTitleStyle}>世界实体关联</span>
          {selectedElement.entityId && onOpenEntityDetail && (
            <button
              onClick={() => onOpenEntityDetail(selectedElement.entityId!)}
              className="btn btn-ghost btn-sm"
              style={{ padding: '0 4px', fontSize: '11px', color: 'var(--accent)' }}
            >
              详情 ↗
            </button>
          )}
        </div>
        <select
          value={selectedElement.entityId || ''}
          onChange={(e) => {
            onUpdateElement({
              ...selectedElement,
              entityId: e.target.value || undefined,
            });
          }}
          style={inputStyle}
        >
          <option value="">-- 未关联实体 --</option>
          {entities.map((ent) => (
            <option key={ent.id} value={ent.id}>
              {ent.name} ({ent.typeId})
            </option>
          ))}
        </select>
      </div>

      {/* 分类归属 */}
      <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '10px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <div style={sectionTitleStyle}>图层分类</div>
        <select
          value={selectedElement.categoryId || ''}
          onChange={(e) => {
            onUpdateElement({
              ...selectedElement,
              categoryId: e.target.value || undefined,
            });
          }}
          style={inputStyle}
        >
          <option value="">-- 未分类 --</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* 锁定元素 */}
      <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={sectionTitleStyle}>锁定元素 (禁止拖拽)</span>
        <input
          type="checkbox"
          checked={selectedElement.locked}
          onChange={(e) => onUpdateElement({ ...selectedElement, locked: e.target.checked })}
        />
      </div>
    </div>
  );
};
