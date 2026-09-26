'use client';

import React, { useState } from 'react';
import type { TilePreset, MapElement } from '../../../lib/types';
import { generateHexTiles } from '../grid/HexGrid';
import { generateSquareTiles } from '../grid/SquareGrid';
import { generateTriangleTiles } from '../grid/TriangleGrid';
import { Modal } from '../../ui/Modal';
import { Button } from '../../ui/Button';

interface GridGeneratorModalProps {
  isOpen: boolean;
  mapId: string;
  activeLayerId: string;
  mapWidth: number;
  mapHeight: number;
  presets: TilePreset[];
  onClose: () => void;
  onGenerate: (newElements: MapElement[]) => void;
}

function OctagonIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'inline-block', verticalAlign: 'middle' }}>
      <polygon points="7.86 2 16.14 2 22 7.86 22 16.14 16.14 22 7.86 22 2 16.14 2 7.86 7.86 2" />
    </svg>
  );
}

const GRID_TYPES: Array<{
  id: 'hex-flat' | 'hex-pointy' | 'square' | 'octagon' | 'triangle';
  label: string;
  icon: React.ReactNode;
}> = [
  { id: 'hex-flat', label: '六边形 (平顶)', icon: '⬡' },
  { id: 'hex-pointy', label: '六边形 (尖顶)', icon: '⬢' },
  { id: 'square', label: '正方网格', icon: '▦' },
  { id: 'octagon', label: '正八边形 (4.8.8)', icon: <OctagonIcon size={14} /> },
  { id: 'triangle', label: '正三角网格', icon: '▲' },
];

export const GridGeneratorModal: React.FC<GridGeneratorModalProps> = ({
  isOpen,
  mapId,
  activeLayerId,
  mapWidth,
  mapHeight,
  presets,
  onClose,
  onGenerate,
}) => {
  const defaultSize = 40;

  const calculateAutoFit = (type: 'hex-flat' | 'hex-pointy' | 'square' | 'octagon' | 'triangle', sVal: number) => {
    if (type === 'hex-flat') {
      const c = Math.max(1, Math.ceil(mapWidth / (sVal * 1.5)) + 1);
      const r = Math.max(1, Math.ceil(mapHeight / (Math.sqrt(3) * sVal)) + 1);
      return { cols: String(c), rows: String(r), startX: '0', startY: '0' };
    } else if (type === 'hex-pointy') {
      const c = Math.max(1, Math.ceil(mapWidth / (Math.sqrt(3) * sVal)) + 1);
      const r = Math.max(1, Math.ceil(mapHeight / (sVal * 1.5)) + 1);
      return { cols: String(c), rows: String(r), startX: '0', startY: '0' };
    } else if (type === 'square') {
      const c = Math.max(1, Math.ceil(mapWidth / sVal));
      const r = Math.max(1, Math.ceil(mapHeight / sVal));
      return { cols: String(c), rows: String(r), startX: '0', startY: '0' };
    } else if (type === 'octagon') {
      const inradius = sVal * Math.cos(Math.PI / 8);
      const step = inradius * 2;
      const c = Math.max(1, Math.ceil(mapWidth / step));
      const r = Math.max(1, Math.ceil(mapHeight / step));
      return { cols: String(c), rows: String(r), startX: '0', startY: '0' };
    } else {
      const h = (Math.sqrt(3) / 2) * sVal;
      const c = Math.max(1, Math.ceil(mapWidth / sVal));
      const r = Math.max(1, Math.ceil(mapHeight / h));
      return { cols: String(c), rows: String(r), startX: '0', startY: '0' };
    }
  };

  const initialFit = calculateAutoFit('hex-flat', defaultSize);

  const [gridType, setGridType] = useState<'hex-flat' | 'hex-pointy' | 'square' | 'octagon' | 'triangle'>('hex-flat');
  const [cols, setCols] = useState(initialFit.cols);
  const [rows, setRows] = useState(initialFit.rows);
  const [size, setSize] = useState('40');
  const [gap, setGap] = useState('0');
  const [startX, setStartX] = useState(initialFit.startX);
  const [startY, setStartY] = useState(initialFit.startY);
  const [selectedPresetId, setSelectedPresetId] = useState(presets[0]?.id || '');

  if (!isOpen) return null;

  const totalTiles = (Number(cols) || 0) * (Number(rows) || 0);
  const activePreset = presets.find((p) => p.id === selectedPresetId) || presets[0]!;

  const handleGridTypeChange = (newType: typeof gridType) => {
    setGridType(newType);
    const fit = calculateAutoFit(newType, Number(size) || defaultSize);
    setCols(fit.cols);
    setRows(fit.rows);
    setStartX(fit.startX);
    setStartY(fit.startY);
  };

  const handleApplyAutoFit = () => {
    const fit = calculateAutoFit(gridType, Number(size) || defaultSize);
    setCols(fit.cols);
    setRows(fit.rows);
    setStartX(fit.startX);
    setStartY(fit.startY);
  };

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    const c = Math.max(1, Math.min(100, Number(cols) || Number(initialFit.cols)));
    const r = Math.max(1, Math.min(100, Number(rows) || Number(initialFit.rows)));
    const s = Math.max(10, Math.min(200, Number(size) || 40));
    const g = Math.max(0, Math.min(50, Number(gap) || 0));
    const sx = Number(startX) || 0;
    const sy = Number(startY) || 0;

    let generated: MapElement[] = [];

    if (gridType === 'hex-flat' || gridType === 'hex-pointy') {
      generated = generateHexTiles(c, r, s, g, sx, sy, gridType, mapId, activeLayerId, activePreset, mapWidth, mapHeight);
    } else if (gridType === 'square') {
      generated = generateSquareTiles(c, r, s, g, sx, sy, mapId, activeLayerId, activePreset, mapWidth, mapHeight);
    } else if (gridType === 'octagon') {
      const inradius = s * Math.cos(Math.PI / 8);
      const step = inradius * 2 + g;
      const octSize = inradius * 2;
      for (let row = 0; row < r; row++) {
        for (let col = 0; col < c; col++) {
          const cx = sx + col * step + inradius;
          const cy = sy + row * step + inradius;
          generated.push({
            id: `tile-oct-${col}-${row}-${Date.now().toString(36)}`,
            mapId,
            layerId: activeLayerId,
            type: 'tile',
            transform: {
              x: cx,
              y: cy,
              width: octSize,
              height: octSize,
              rotation: 0,
            },
            style: {
              fillColor: activePreset.fill.type === 'color' ? activePreset.fill.color : '#386641',
              fillOpacity: 1,
              strokeColor: activePreset.strokeColor || '#284d30',
              strokeWidth: activePreset.strokeWidth ?? 1,
              strokeStyle: 'solid',
            },
            data: {
              shape: 'octagon',
              grid: { row, column: col },
              fill: activePreset.fill,
            },
            categoryId: activePreset.category,
            visible: true,
            locked: false,
            zIndex: 1,
          });

          // Truncated square tiling gap between 4 octagons
          if (row < r - 1 && col < c - 1) {
            const sqCx = cx + step / 2;
            const sqCy = cy + step / 2;
            generated.push({
              id: `tile-oct-gap-${col}-${row}-${Date.now().toString(36)}`,
              mapId,
              layerId: activeLayerId,
              type: 'tile',
              transform: {
                x: sqCx,
                y: sqCy,
                width: octSize,
                height: octSize,
                rotation: 0,
              },
              style: {
                fillColor: activePreset.fill.type === 'color' ? activePreset.fill.color : '#386641',
                fillOpacity: 1,
                strokeColor: activePreset.strokeColor || '#284d30',
                strokeWidth: activePreset.strokeWidth ?? 1,
                strokeStyle: 'solid',
              },
              data: {
                shape: 'square',
                isOctagonGap: true,
                grid: { row, column: col },
                fill: activePreset.fill,
              },
              categoryId: activePreset.category,
              visible: true,
              locked: false,
              zIndex: 1,
            });
          }
        }
      }
    } else if (gridType === 'triangle') {
      generated = generateTriangleTiles(c, r, s, sx, sy, mapId, activeLayerId, activePreset, mapWidth, mapHeight);
    }

    onGenerate(generated);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="批量生成网格地块"
      maxWidth="480px"
      footer={
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
          <button
            type="button"
            onClick={handleApplyAutoFit}
            style={{
              padding: '6px 12px',
              fontSize: '11.5px',
              fontWeight: 500,
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border-default)',
              background: 'transparent',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
            }}
          >
            ↺ 铺满整张地图
          </button>
          <div style={{ display: 'flex', gap: '8px' }}>
            <Button variant="secondary" onClick={onClose}>
              取消
            </Button>
            <Button variant="gold" onClick={handleGenerate}>
              生成地块 ({totalTiles} 格)
            </Button>
          </div>
        </div>
      }
    >
      <form onSubmit={handleGenerate} style={{ display: 'flex', flexDirection: 'column', gap: '14px', fontSize: '12px' }}>
        {/* 网格类型 */}
        <div>
          <label style={{ display: 'block', marginBottom: '6px', fontWeight: 600, color: 'var(--text-secondary)' }}>
            网格几何类型
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            {GRID_TYPES.map((opt) => {
              const isSelected = gridType === opt.id;
              return (
                <button
                  type="button"
                  key={opt.id}
                  onClick={() => handleGridTypeChange(opt.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '8px 12px',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid',
                    borderColor: isSelected ? 'var(--canon-gold)' : 'var(--border-default)',
                    background: isSelected ? 'var(--bg-surface-active)' : 'var(--bg-surface)',
                    color: isSelected ? 'var(--canon-gold)' : 'var(--text-primary)',
                    fontWeight: isSelected ? 600 : 400,
                    cursor: 'pointer',
                    transition: 'all 0.12s ease',
                    boxShadow: isSelected ? '0 0 0 1px var(--canon-gold)' : 'none',
                  }}
                >
                  <span style={{ fontSize: '16px' }}>{opt.icon}</span>
                  <span style={{ fontSize: '12px' }}>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 列数与行数 */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-secondary)' }}>
              列数 (Cols)
            </label>
            <input
              type="number"
              min="1"
              max="100"
              value={cols}
              onChange={(e) => setCols(e.target.value)}
              style={{
                width: '100%',
                padding: '6px 10px',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-default)',
                background: 'var(--bg-input)',
                color: 'var(--text-primary)',
                fontFamily: 'var(--font-mono)',
              }}
            />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-secondary)' }}>
              行数 (Rows)
            </label>
            <input
              type="number"
              min="1"
              max="100"
              value={rows}
              onChange={(e) => setRows(e.target.value)}
              style={{
                width: '100%',
                padding: '6px 10px',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-default)',
                background: 'var(--bg-input)',
                color: 'var(--text-primary)',
                fontFamily: 'var(--font-mono)',
              }}
            />
          </div>
        </div>

        {/* 大小与间距 */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-secondary)' }}>
              地块大小 (px)
            </label>
            <input
              type="number"
              min="10"
              max="200"
              value={size}
              onChange={(e) => setSize(e.target.value)}
              style={{
                width: '100%',
                padding: '6px 10px',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-default)',
                background: 'var(--bg-input)',
                color: 'var(--text-primary)',
                fontFamily: 'var(--font-mono)',
              }}
            />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-secondary)' }}>
              网格间隙 Gap (px)
            </label>
            <input
              type="number"
              min="0"
              max="30"
              value={gap}
              onChange={(e) => setGap(e.target.value)}
              style={{
                width: '100%',
                padding: '6px 10px',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-default)',
                background: 'var(--bg-input)',
                color: 'var(--text-primary)',
                fontFamily: 'var(--font-mono)',
              }}
            />
          </div>
        </div>

        {/* 填充地块预设 */}
        <div>
          <label style={{ display: 'block', marginBottom: '4px', color: 'var(--text-secondary)' }}>
            初始地形预设
          </label>
          <select
            value={selectedPresetId}
            onChange={(e) => setSelectedPresetId(e.target.value)}
            style={{
              width: '100%',
              padding: '6px 10px',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border-default)',
              background: 'var(--bg-input)',
              color: 'var(--text-primary)',
            }}
          >
            {presets.map((p) => {
              const color = p.fill.type === 'color' ? p.fill.color : '#666';
              return (
                <option key={p.id} value={p.id}>
                  {p.name} ({color})
                </option>
              );
            })}
          </select>
        </div>

        {/* 预计生成信息 */}
        <div
          style={{
            padding: '10px 14px',
            borderRadius: 'var(--radius-md)',
            background: 'var(--bg-surface-active)',
            border: '1px solid var(--border-subtle)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span style={{ color: 'var(--text-secondary)' }}>预计生成数量</span>
          <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--canon-gold)', fontSize: '13px' }}>
            {totalTiles} 个地块单元
          </span>
        </div>
      </form>
    </Modal>
  );
};
