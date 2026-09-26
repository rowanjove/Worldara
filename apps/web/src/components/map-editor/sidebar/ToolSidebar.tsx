'use client';

import React, { useState } from 'react';
import type {
  MapLayer,
  TilePreset,
  MapCategory,
  Entity,
} from '../../../lib/types';
import type { ToolType } from '../types';

interface ToolSidebarProps {
  currentTool: ToolType;
  brushPreset: TilePreset;
  brushRadius: number;
  presets: TilePreset[];
  layers: MapLayer[];
  activeLayerId: string;
  categories: MapCategory[];
  filterCategoryId?: string | undefined;
  entities: Entity[];
  activeStamp?: { icon: string; label: string } | null | undefined;
  onSelectTool: (tool: ToolType) => void;
  onSelectBrushPreset: (preset: TilePreset) => void;
  onSelectBrushRadius: (radius: number) => void;
  onSelectLayer: (layerId: string) => void;
  onToggleLayerVisible: (layerId: string) => void;
  onCreateLayer: (name: string) => void;
  onDeleteLayer: (layerId: string) => void;
  onSelectCategoryFilter: (categoryId?: string) => void;
  onSelectAllInCategory: (categoryId: string) => void;
  onAddPreset?: ((preset: TilePreset) => void) | undefined;
  onSelectEntity?: ((entityId: string) => void) | undefined;
  onPlaceImage?: ((imageUrl: string, name?: string) => void) | undefined;
  onPlaceMarker?: ((icon: string, label: string) => void) | undefined;
  onSelectStamp?: ((stamp: { icon: string; label: string }) => void) | undefined;
}

const BUILTIN_TEXTURES = [
  { name: '平原草地', color: '#48bb78' },
  { name: '茂密森林', color: '#276749' },
  { name: '山脉岩石', color: '#718096' },
  { name: '雪山冰川', color: '#e2e8f0' },
  { name: '深邃水域', color: '#3182ce' },
  { name: '浅滩海岸', color: '#63b3ed' },
  { name: '荒芜沙漠', color: '#d69e2e' },
  { name: '焦黑荒原', color: '#744210' },
  { name: '暗影沼泽', color: '#4a5568' },
  { name: '熔岩火山', color: '#c53030' },
];

const BUILTIN_TOKENS = [
  { icon: '🏰', label: '主城要塞' },
  { icon: '⛺', label: '营地驿站' },
  { icon: '⚔️', label: '古代战场' },
  { icon: '⚓', label: '港口码头' },
  { icon: '🏔', label: '高峰隘口' },
  { icon: '🌲', label: '隐秘树海' },
  { icon: '🏛', label: '远古遗迹' },
  { icon: '💎', label: '资源矿区' },
  { icon: '💀', label: '危险禁地' },
  { icon: '⛩', label: '圣所神殿' },
];

const TABS: Array<{ id: 'presets' | 'assets' | 'layers' | 'categories' | 'entities'; label: string }> = [
  { id: 'presets', label: '地块' },
  { id: 'assets', label: '素材' },
  { id: 'layers', label: '图层' },
  { id: 'categories', label: '分类' },
  { id: 'entities', label: '实体' },
];

export const ToolSidebar: React.FC<ToolSidebarProps> = ({
  currentTool,
  brushPreset,
  brushRadius,
  presets,
  layers,
  activeLayerId,
  categories,
  filterCategoryId,
  entities,
  activeStamp,
  onSelectTool,
  onSelectBrushPreset,
  onSelectBrushRadius,
  onSelectLayer,
  onToggleLayerVisible,
  onCreateLayer,
  onDeleteLayer,
  onSelectCategoryFilter,
  onSelectAllInCategory,
  onSelectEntity,
  onPlaceImage,
  onPlaceMarker,
  onSelectStamp,
}) => {
  const [activeTab, setActiveTab] = useState<'presets' | 'assets' | 'layers' | 'categories' | 'entities'>('presets');
  const [newLayerName, setNewLayerName] = useState('');
  const [entityQuery, setEntityQuery] = useState('');
  const [customImageUrl, setCustomImageUrl] = useState('');

  const filteredEntities = entities
    .filter((e) => e.name.toLowerCase().includes(entityQuery.toLowerCase()))
    .slice(0, 30);

  return (
    <div
      style={{
        width: '260px',
        minWidth: '260px',
        maxWidth: '260px',
        background: 'var(--bg-surface)',
        borderRight: '1px solid var(--border-default)',
        display: 'flex',
        flexDirection: 'column',
        userSelect: 'none',
        flexShrink: 0,
        height: '100%',
        overflow: 'hidden',
        fontSize: '12px',
        color: 'var(--text-secondary)',
      }}
    >
      {/* 顶部标签切换器 */}
      <div
        style={{
          display: 'flex',
          background: 'var(--bg-app)',
          padding: '4px',
          borderBottom: '1px solid var(--border-default)',
          gap: '2px',
          flexShrink: 0,
        }}
      >
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              style={{
                flex: 1,
                padding: '6px 2px',
                fontSize: '12px',
                fontWeight: isActive ? 600 : 500,
                textAlign: 'center',
                borderRadius: 'var(--radius-sm)',
                border: 'none',
                background: isActive ? 'var(--bg-surface)' : 'transparent',
                color: isActive ? 'var(--text-primary)' : 'var(--text-tertiary)',
                cursor: 'pointer',
                transition: 'all 0.12s ease',
                boxShadow: isActive ? '0 1px 3px rgba(0,0,0,0.15)' : 'none',
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: 地块与笔刷 */}
      {activeTab === 'presets' && (
        <div style={{ flex: 1, overflowY: 'auto', padding: '12px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ fontWeight: 600, fontSize: '12px', color: 'var(--text-primary)' }}>地块预设</span>
              <span style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>
                {currentTool === 'brush' ? '🖌 笔刷涂抹中' : '⬡ 单格放置'}
              </span>
            </div>

            {/* 当顶部工具栏处于笔刷模式时，联动展示范围调节 */}
            {currentTool === 'brush' && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  marginBottom: '10px',
                  background: 'var(--bg-app)',
                  padding: '6px 10px',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-default)',
                }}
              >
              <span style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>笔刷范围:</span>
              <div style={{ display: 'flex', gap: '4px' }}>
                {[
                  { r: 1, label: '单格' },
                  { r: 3, label: '3格' },
                  { r: 5, label: '5格' },
                  { r: 7, label: '7格' },
                ].map(({ r, label }) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => onSelectBrushRadius(r)}
                    style={{
                      padding: '2px 7px',
                      fontSize: '11px',
                      borderRadius: 'var(--radius-sm)',
                      border: 'none',
                      cursor: 'pointer',
                      background: brushRadius === r ? 'var(--canon-gold)' : 'transparent',
                      color: brushRadius === r ? '#ffffff' : 'var(--text-secondary)',
                      fontWeight: brushRadius === r ? 700 : 500,
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}

            {/* 预设卡片网格 */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
              {presets.map((p) => {
                const isSelected = brushPreset.id === p.id;
                const color = p.fill.type === 'color' ? p.fill.color : '#4a5568';
                return (
                  <div
                    key={p.id}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.effectAllowed = 'copy';
                      const payload = JSON.stringify({ type: 'tile-preset', preset: p });
                      e.dataTransfer.setData('application/worldara-dnd', payload);
                      e.dataTransfer.setData('application/json', payload);
                      e.dataTransfer.setData('text/plain', payload);
                    }}
                    onClick={() => {
                      onSelectBrushPreset(p);
                      if (currentTool !== 'tile' && currentTool !== 'brush') {
                        onSelectTool('tile');
                      }
                    }}
                    title={`${p.name} (点击选中，也可直接拖入画布)`}
                    style={{
                      aspectRatio: '1',
                      padding: '8px 4px',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid',
                      borderColor: isSelected ? 'var(--canon-gold)' : 'var(--border-default)',
                      background: isSelected ? 'var(--bg-surface-active)' : 'var(--bg-app)',
                      color: isSelected ? 'var(--text-primary)' : 'var(--text-secondary)',
                      cursor: 'grab',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                      transition: 'all 0.15s ease',
                      boxShadow: isSelected ? '0 0 0 1px var(--canon-gold)' : 'none',
                      userSelect: 'none',
                    }}
                  >
                    <div
                      style={{
                        width: '24px',
                        height: '24px',
                        borderRadius: '6px',
                        backgroundColor: color,
                        border: '1.5px solid rgba(255,255,255,0.25)',
                        boxShadow: '0 2px 4px rgba(0,0,0,0.15)',
                        flexShrink: 0,
                      }}
                    />
                    <div style={{ width: '100%', textAlign: 'center' }}>
                      <div style={{ fontWeight: 600, fontSize: '11px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {p.name}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 简要操作指引 */}
          <div
            style={{
              padding: '10px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--bg-app)',
              border: '1px solid var(--border-default)',
              fontSize: '11px',
              color: 'var(--text-tertiary)',
              lineHeight: 1.6,
            }}
          >
            <div style={{ fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>操作提示</div>
            <div>• 支持直接将左侧卡片<b>拖拽</b>至画布放置</div>
            <div>• 单击卡片可激活画笔或放置工具</div>
            <div>• 按住 [Shift+B] 可使用笔刷连续涂抹</div>
          </div>
        </div>
      )}

      {/* Tab 2: 素材库 */}
      {activeTab === 'assets' && (
        <div style={{ flex: 1, overflowY: 'auto', padding: '12px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <div style={{ fontWeight: 600, fontSize: '12px', color: 'var(--text-primary)' }}>
                地标图章
              </div>
              <span style={{ fontSize: '10.5px', color: 'var(--text-tertiary)' }}>可拖拽或点击</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
              {BUILTIN_TOKENS.map((token, idx) => {
                const isSelected = activeStamp?.icon === token.icon && currentTool === 'marker';
                return (
                  <div
                    key={idx}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.effectAllowed = 'copy';
                      const payload = { type: 'marker', icon: token.icon, label: token.label };
                      const payloadStr = JSON.stringify(payload);
                      e.dataTransfer.setData('application/worldara-dnd', payloadStr);
                      e.dataTransfer.setData('application/json', payloadStr);
                      e.dataTransfer.setData('text/plain', payloadStr);
                      if (typeof window !== 'undefined') {
                        (window as unknown as { __WORLDARA_CURRENT_DRAG__?: unknown }).__WORLDARA_CURRENT_DRAG__ = payload;
                      }
                    }}
                    onDragEnd={() => {
                      if (typeof window !== 'undefined') {
                        delete (window as unknown as { __WORLDARA_CURRENT_DRAG__?: unknown }).__WORLDARA_CURRENT_DRAG__;
                      }
                    }}
                    onClick={() => {
                      onSelectStamp?.({ icon: token.icon, label: token.label });
                    }}
                    onDoubleClick={() => {
                      onPlaceMarker?.(token.icon, token.label);
                    }}
                    title={`${token.label} (点击激活戳放，双击居中放置，亦可直接拖入画布)`}
                    style={{
                      aspectRatio: '1',
                      padding: '8px 4px',
                      borderRadius: 'var(--radius-md)',
                      border: isSelected ? '2px solid var(--canon-gold)' : '1px solid var(--border-default)',
                      background: isSelected ? 'rgba(217, 119, 6, 0.15)' : 'var(--bg-app)',
                      color: isSelected ? 'var(--canon-gold)' : 'var(--text-secondary)',
                      cursor: 'grab',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                      transition: 'all 0.15s ease',
                      userSelect: 'none',
                      boxShadow: isSelected ? '0 0 10px rgba(217, 119, 6, 0.35)' : 'none',
                    }}
                  >
                    <span style={{ fontSize: '24px', lineHeight: 1 }}>{token.icon}</span>
                    <span style={{ fontSize: '11px', fontWeight: isSelected ? 700 : 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '100%' }}>
                      {token.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '10px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <div style={{ fontWeight: 600, fontSize: '12px', color: 'var(--text-primary)' }}>
                地貌色卡
              </div>
              <span style={{ fontSize: '10.5px', color: 'var(--text-tertiary)' }}>可拖拽或涂抹</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
              {BUILTIN_TEXTURES.map((tex, idx) => (
                <div
                  key={idx}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.effectAllowed = 'copy';
                    const payload = JSON.stringify({ type: 'tile-color', color: tex.color, name: tex.name });
                    e.dataTransfer.setData('application/worldara-dnd', payload);
                    e.dataTransfer.setData('application/json', payload);
                    e.dataTransfer.setData('text/plain', payload);
                  }}
                  onClick={() => {
                    onSelectBrushPreset({
                      ...brushPreset,
                      fill: { type: 'color', color: tex.color },
                    });
                    onSelectTool('brush');
                  }}
                  title={`${tex.name} (点击选色笔刷，也可直接拖入画布)`}
                  style={{
                    aspectRatio: '1',
                    padding: '8px 4px',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border-default)',
                    background: 'var(--bg-app)',
                    color: 'var(--text-secondary)',
                    cursor: 'grab',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    transition: 'all 0.15s ease',
                    userSelect: 'none',
                  }}
                >
                  <div
                    style={{
                      width: '24px',
                      height: '24px',
                      borderRadius: '6px',
                      backgroundColor: tex.color,
                      border: '1.5px solid rgba(255,255,255,0.25)',
                      boxShadow: '0 2px 4px rgba(0,0,0,0.15)',
                    }}
                  />
                  <span style={{ fontSize: '11px', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '100%' }}>
                    {tex.name}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '10px' }}>
            <div style={{ fontWeight: 600, fontSize: '12px', color: 'var(--text-primary)', marginBottom: '6px' }}>
              自定义图片要素
            </div>
            <input
              type="text"
              placeholder="图片链接 URL…"
              value={customImageUrl}
              onChange={(e) => setCustomImageUrl(e.target.value)}
              style={{ width: '100%', fontSize: '12px', marginBottom: '8px' }}
            />
            <label
              style={{
                display: 'block',
                padding: '6px',
                textAlign: 'center',
                background: 'var(--bg-app)',
                border: '1px dashed var(--border-strong)',
                borderRadius: 'var(--radius-sm)',
                fontSize: '11px',
                cursor: 'pointer',
                color: 'var(--text-secondary)',
              }}
            >
              <span>📁 上传本地图片</span>
              <input
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    const reader = new FileReader();
                    reader.onload = () => {
                      if (typeof reader.result === 'string') {
                        setCustomImageUrl(reader.result);
                      }
                    };
                    reader.readAsDataURL(file);
                  }
                }}
              />
            </label>
            {customImageUrl && (
              <div style={{ marginTop: '8px' }}>
                <button
                  type="button"
                  onClick={() => {
                    onPlaceImage?.(customImageUrl, '图片要素');
                    setCustomImageUrl('');
                  }}
                  className="btn btn-gold btn-sm"
                  style={{ width: '100%' }}
                >
                  放置到画布中心
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 3: 图层管理 */}
      {activeTab === 'layers' && (
        <div style={{ flex: 1, overflowY: 'auto', padding: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ fontWeight: 600, fontSize: '12px', color: 'var(--text-primary)' }}>图层列表</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {layers.map((layer) => {
              const isActive = activeLayerId === layer.id;
              return (
                <div
                  key={layer.id}
                  onClick={() => onSelectLayer(layer.id)}
                  style={{
                    padding: '8px 10px',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid',
                    borderColor: isActive ? 'var(--canon-gold)' : 'var(--border-default)',
                    background: isActive ? 'var(--bg-surface-active)' : 'var(--bg-app)',
                    color: 'var(--text-primary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleLayerVisible(layer.id);
                      }}
                      style={{ border: 'none', background: 'transparent', cursor: 'pointer', fontSize: '13px' }}
                      title={layer.visible ? '隐藏图层' : '显示图层'}
                    >
                      {layer.visible ? '👁' : '🕶'}
                    </button>
                    <span style={{ fontSize: '12px', fontWeight: isActive ? 600 : 400, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {layer.name}
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ fontSize: '10px', fontFamily: 'var(--font-mono)', color: 'var(--text-tertiary)' }}>
                      {layer.kind}
                    </span>
                    {layers.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteLayer(layer.id);
                        }}
                        style={{ border: 'none', background: 'transparent', color: 'var(--danger)', cursor: 'pointer', fontSize: '14px', padding: '0 2px' }}
                        title="删除图层"
                      >
                        ×
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div style={{ display: 'flex', gap: '6px', marginTop: '6px' }}>
            <input
              type="text"
              placeholder="新图层名称…"
              value={newLayerName}
              onChange={(e) => setNewLayerName(e.target.value)}
              style={{ flex: 1, fontSize: '12px' }}
            />
            <button
              type="button"
              onClick={() => {
                if (newLayerName.trim()) {
                  onCreateLayer(newLayerName.trim());
                  setNewLayerName('');
                }
              }}
              className="btn btn-secondary btn-sm"
            >
              添加
            </button>
          </div>
        </div>
      )}

      {/* Tab 4: 分类筛选 */}
      {activeTab === 'categories' && (
        <div style={{ flex: 1, overflowY: 'auto', padding: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: 600, fontSize: '12px', color: 'var(--text-primary)' }}>分类筛选</span>
            {filterCategoryId && (
              <button
                type="button"
                onClick={() => onSelectCategoryFilter(undefined)}
                style={{ border: 'none', background: 'transparent', color: 'var(--accent)', cursor: 'pointer', fontSize: '11px' }}
              >
                重置全部
              </button>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <button
              type="button"
              onClick={() => onSelectCategoryFilter(undefined)}
              style={{
                padding: '8px 10px',
                borderRadius: 'var(--radius-md)',
                border: '1px solid',
                borderColor: !filterCategoryId ? 'var(--canon-gold)' : 'var(--border-default)',
                background: !filterCategoryId ? 'var(--bg-surface-active)' : 'var(--bg-app)',
                color: 'var(--text-primary)',
                textAlign: 'left',
                cursor: 'pointer',
                fontWeight: !filterCategoryId ? 600 : 400,
              }}
            >
              全部要素 (不按分类过滤)
            </button>

            {categories.map((cat) => {
              const isFiltered = filterCategoryId === cat.id;
              return (
                <div
                  key={cat.id}
                  style={{
                    padding: '8px 10px',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid',
                    borderColor: isFiltered ? 'var(--canon-gold)' : 'var(--border-default)',
                    background: isFiltered ? 'var(--bg-surface-active)' : 'var(--bg-app)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => onSelectCategoryFilter(isFiltered ? undefined : cat.id)}
                    style={{
                      border: 'none',
                      background: 'transparent',
                      color: 'var(--text-primary)',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      flex: 1,
                      textAlign: 'left',
                    }}
                  >
                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: cat.color || '#3b82f6' }} />
                    <span style={{ fontSize: '12px', fontWeight: isFiltered ? 600 : 400 }}>{cat.name}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectAllInCategory(cat.id)}
                    style={{
                      border: '1px solid var(--border-subtle)',
                      background: 'var(--bg-surface)',
                      color: 'var(--text-secondary)',
                      borderRadius: 'var(--radius-sm)',
                      padding: '2px 6px',
                      fontSize: '10px',
                      cursor: 'pointer',
                    }}
                    title="选择该分类下所有要素"
                  >
                    全选
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 5: 实体关联 */}
      {activeTab === 'entities' && (
        <div style={{ flex: 1, overflowY: 'auto', padding: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ fontWeight: 600, fontSize: '12px', color: 'var(--text-primary)' }}>实体快速标绘</div>
          <input
            type="text"
            placeholder="搜索实体名称…"
            value={entityQuery}
            onChange={(e) => setEntityQuery(e.target.value)}
            style={{ width: '100%', fontSize: '12px' }}
          />
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', overflowY: 'auto', maxHeight: '420px' }}>
            {filteredEntities.map((ent) => (
              <div
                key={ent.id}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.effectAllowed = 'copy';
                  const payload = JSON.stringify({ type: 'entity', id: ent.id, name: ent.name });
                  e.dataTransfer.setData('application/worldara-dnd', payload);
                  e.dataTransfer.setData('application/json', payload);
                  e.dataTransfer.setData('text/plain', payload);
                }}
                onClick={() => onSelectEntity?.(ent.id)}
                title={`${ent.name} (点击选中，也可直接拖入画布标绘)`}
                style={{
                  padding: '6px 10px',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-subtle)',
                  background: 'var(--bg-app)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  cursor: 'grab',
                  fontSize: '12px',
                  color: 'var(--text-primary)',
                  userSelect: 'none',
                }}
              >
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ent.name}</span>
                <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', fontFamily: 'var(--font-mono)' }}>
                  {ent.typeId}
                </span>
              </div>
            ))}
            {filteredEntities.length === 0 && (
              <div style={{ textAlign: 'center', color: 'var(--text-tertiary)', padding: '16px 0', fontSize: '11px' }}>
                未找到匹配实体
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
