'use client';

import React, { useState } from 'react';
import { Modal } from '../../ui/Modal';
import { Button } from '../../ui/Button';

interface CreateMapModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (data: {
    name: string;
    width: number;
    height: number;
    gridType: 'square' | 'hex-flat' | 'hex-pointy' | 'triangle' | 'octagon' | 'free';
    backgroundColor: string;
    file: File | null;
  }) => Promise<unknown>;
  existingMaps?: Array<{ name: string }> | undefined;
}

export function computeSequentialMapName(existingMaps?: Array<{ name: string }> | undefined): string {
  const existing = existingMaps || [];
  const existingNames = new Set(existing.map((m) => m.name.trim()));
  let maxNum = 0;
  for (const m of existing) {
    const match = m.name.trim().match(/^地图\s*(\d+)$/);
    if (match && match[1]) {
      const num = parseInt(match[1], 10);
      if (num > maxNum) maxNum = num;
    }
  }
  let index = maxNum > 0 ? maxNum + 1 : 1;
  while (existingNames.has(`地图 ${index}`) || existingNames.has(`地图${index}`)) {
    index++;
  }
  return `地图 ${index}`;
}

const COLOR_PRESETS = [
  { name: '暗夜曜黑', color: '#1e2025' },
  { name: '古典羊皮纸', color: '#f4ede2' },
  { name: '浩瀚深海', color: '#162f4e' },
  { name: '静谧森林', color: '#183a27' },
  { name: '山岩大地', color: '#3e2d23' },
];

const SIZE_PRESETS = [
  { label: '绘图推荐 (1200×800)', w: 1200, h: 800 },
  { label: '桌面高清 (1920×1080)', w: 1920, h: 1080 },
  { label: '正方地图 (1000×1000)', w: 1000, h: 1000 },
];

function OctagonIcon({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'inline-block', verticalAlign: 'middle' }}>
      <polygon points="7.86 2 16.14 2 22 7.86 22 16.14 16.14 22 7.86 22 2 16.14 2 7.86 7.86 2" />
    </svg>
  );
}

const GRID_OPTIONS: Array<{
  id: 'hex-flat' | 'hex-pointy' | 'square' | 'octagon' | 'triangle' | 'free';
  label: string;
  icon: React.ReactNode;
}> = [
  { id: 'hex-flat', label: '六边形 (平顶)', icon: '⬡' },
  { id: 'hex-pointy', label: '六边形 (尖顶)', icon: '⬢' },
  { id: 'square', label: '正方网格', icon: '▦' },
  { id: 'octagon', label: '正八边形', icon: <OctagonIcon size={14} /> },
  { id: 'triangle', label: '正三角网格', icon: '▲' },
  { id: 'free', label: '无网格 (自由)', icon: '⛶' },
];

export const CreateMapModal: React.FC<CreateMapModalProps> = ({
  isOpen,
  onClose,
  onCreate,
  existingMaps,
}) => {
  const [name, setName] = useState('');
  const [width, setWidth] = useState('1200');
  const [height, setHeight] = useState('800');
  const [gridType, setGridType] = useState<'free' | 'square' | 'hex-flat' | 'hex-pointy' | 'triangle' | 'octagon'>('hex-flat');
  const [bgType, setBgType] = useState<'color' | 'transparent' | 'image'>('color');
  const [bgColor, setBgColor] = useState('#18191c');
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  const defaultName = React.useMemo(() => computeSequentialMapName(existingMaps), [existingMaps]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalName = name.trim() || defaultName;

    setLoading(true);
    try {
      await onCreate({
        name: finalName,
        width: Math.max(200, Number(width) || 1200),
        height: Math.max(200, Number(height) || 800),
        gridType,
        backgroundColor: bgType === 'transparent' ? 'transparent' : bgColor,
        file: bgType === 'image' ? file : null,
      });
      setName('');
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        setName('');
        onClose();
      }}
      title="新建地图"
      maxWidth="580px"
      footer={
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', width: '100%' }}>
          <Button
            variant="secondary"
            onClick={() => {
              setName('');
              onClose();
            }}
            disabled={loading}
          >
            取消
          </Button>
          <Button variant="gold" onClick={handleSubmit} disabled={loading}>
            {loading ? '正在创建...' : '创建地图'}
          </Button>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="map-create-form" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {/* 地图名称 */}
        <div className="map-create-section">
          <label className="map-create-label">
            <span>地图名称</span>
            <span className="map-create-hint" style={{ color: 'var(--text-tertiary)' }}>
              选填，留空自动分配为「{defaultName}」
            </span>
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={`选填，留空自动分配为「${defaultName}」`}
            style={{ width: '100%' }}
          />
        </div>

        {/* 画布尺寸 */}
        <div className="map-create-section">
          <div className="map-create-label">
            <span>画布尺寸 (像素)</span>
            <div style={{ display: 'flex', gap: '6px' }}>
              {SIZE_PRESETS.map((p) => (
                <button
                  type="button"
                  key={p.label}
                  onClick={() => {
                    setWidth(String(p.w));
                    setHeight(String(p.h));
                  }}
                  className="btn btn-ghost btn-sm"
                  style={{
                    fontSize: '11px',
                    padding: '2px 6px',
                    background: width === String(p.w) && height === String(p.h) ? 'var(--bg-surface-active)' : 'transparent',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 'var(--radius-sm)',
                  }}
                >
                  {p.w}×{p.h}
                </button>
              ))}
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div>
              <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginBottom: '4px' }}>宽度 (px)</div>
              <input
                type="number"
                min="200"
                max="10000"
                value={width}
                onChange={(e) => setWidth(e.target.value)}
                style={{ fontFamily: 'var(--font-mono)' }}
              />
            </div>
            <div>
              <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginBottom: '4px' }}>高度 (px)</div>
              <input
                type="number"
                min="200"
                max="10000"
                value={height}
                onChange={(e) => setHeight(e.target.value)}
                style={{ fontFamily: 'var(--font-mono)' }}
              />
            </div>
          </div>
        </div>

        {/* 背景样式 */}
        <div className="map-create-section">
          <label className="map-create-label">
            <span>背景画布</span>
            <span className="map-create-hint">纯色可直接生成，无需上传图片</span>
          </label>

          {/* 模式分段选择器 */}
          <div className="map-segmented-group">
            <button
              type="button"
              onClick={() => setBgType('color')}
              className={`map-segmented-btn ${bgType === 'color' ? 'active' : ''}`}
            >
              纯色画布 (推荐)
            </button>
            <button
              type="button"
              onClick={() => setBgType('transparent')}
              className={`map-segmented-btn ${bgType === 'transparent' ? 'active' : ''}`}
            >
              透明画布
            </button>
            <button
              type="button"
              onClick={() => setBgType('image')}
              className={`map-segmented-btn ${bgType === 'image' ? 'active' : ''}`}
            >
              导入底图
            </button>
          </div>

          {/* 纯色选择区域 */}
          {bgType === 'color' && (
            <div
              style={{
                background: 'var(--bg-app)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-md)',
                padding: '12px',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <input
                  type="color"
                  value={bgColor}
                  onChange={(e) => setBgColor(e.target.value)}
                  style={{
                    width: '38px',
                    height: '38px',
                    padding: '2px',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border-strong)',
                    cursor: 'pointer',
                    background: 'transparent',
                    flexShrink: 0,
                  }}
                  title="选择任意颜色"
                />
                <input
                  type="text"
                  value={bgColor}
                  onChange={(e) => setBgColor(e.target.value)}
                  placeholder="#18191c"
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '13px',
                    flex: 1,
                  }}
                />
              </div>

              {/* 常用色卡 */}
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginBottom: '6px' }}>预设底色：</div>
                <div className="map-preset-row">
                  {COLOR_PRESETS.map((p) => {
                    const isSelected = bgColor.toLowerCase() === p.color.toLowerCase();
                    return (
                      <button
                        type="button"
                        key={p.color}
                        onClick={() => setBgColor(p.color)}
                        className={`map-preset-chip ${isSelected ? 'active' : ''}`}
                      >
                        <span
                          className="map-color-indicator"
                          style={{
                            backgroundColor: p.color,
                            width: '14px',
                            height: '14px',
                            borderRadius: '50%',
                            border: '1px solid rgba(255, 255, 255, 0.25)',
                            boxShadow: 'inset 0 0 0 1px rgba(0, 0, 0, 0.25), 0 1px 2px rgba(0, 0, 0, 0.3)',
                            flexShrink: 0,
                          }}
                        />
                        <span>{p.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 透明画布说明 */}
          {bgType === 'transparent' && (
            <div
              style={{
                background: 'var(--bg-app)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-md)',
                padding: '12px',
                fontSize: '12px',
                color: 'var(--text-secondary)',
                lineHeight: 1.5,
              }}
            >
              画布将以透明通道创建，适合直接绘制领地板块、标绘地标或叠加到其他背景图层上方。
            </div>
          )}

          {/* 导入底图区域 */}
          {bgType === 'image' && (
            <div
              style={{
                background: 'var(--bg-app)',
                border: '1px dashed var(--border-strong)',
                borderRadius: 'var(--radius-md)',
                padding: '14px',
                textAlign: 'center',
              }}
            >
              <input
                type="file"
                accept="image/png, image/jpeg, image/webp, image/svg+xml"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                style={{
                  display: 'block',
                  margin: '0 auto 6px auto',
                  fontSize: '12px',
                  color: 'var(--text-secondary)',
                  cursor: 'pointer',
                }}
              />
              <div style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>
                支持 PNG、JPG、WebP 格式图片，图片将作为地图基础底图
              </div>
              {file && (
                <div style={{ marginTop: '8px', fontSize: '12px', color: 'var(--canon-gold)', fontWeight: 600 }}>
                  已选文件：{file.name} ({(file.size / 1024).toFixed(1)} KB)
                </div>
              )}
            </div>
          )}
        </div>

        {/* 初始网格 */}
        <div className="map-create-section">
          <label className="map-create-label">
            <span>坐标网格</span>
            <span className="map-create-hint">创建后可在网格面板随时调整</span>
          </label>
          <div className="map-grid-selector">
            {GRID_OPTIONS.map((opt) => {
              const isSelected = gridType === opt.id;
              return (
                <button
                  type="button"
                  key={opt.id}
                  onClick={() => setGridType(opt.id)}
                  className={`map-grid-card ${isSelected ? 'active' : ''}`}
                >
                  <span style={{ fontSize: '15px', color: isSelected ? 'var(--canon-gold)' : 'var(--text-tertiary)' }}>
                    {opt.icon}
                  </span>
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </form>
    </Modal>
  );
};
