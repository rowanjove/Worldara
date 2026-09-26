'use client';

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import type {
  World,
  WorldMap,
  MapLayer,
  MapElement,
  MapSettings,
  TilePreset,
  MapCategory,
  Entity,
} from '../../lib/types';
import type { ToolType, SaveStatus, ViewportState } from './types';
import { DEFAULT_MAP_SETTINGS, DEFAULT_TILE_PRESETS } from './types';
import { MapCanvas } from './canvas/MapCanvas';
import { MapToolbar } from './toolbar/MapToolbar';
import { ToolSidebar } from './sidebar/ToolSidebar';
import { PropertyPanel } from './properties/PropertyPanel';
import { CreateMapModal } from './dialogs/CreateMapModal';
import { GridGeneratorModal } from './dialogs/GridGeneratorModal';
import {
  MapHistory,
  makeAddElementsCommand,
  makeDeleteElementsCommand,
  makeUpdateElementsCommand,
} from './history/MapHistory';
import { calculateFitViewport } from './utils/viewport';

export interface MapEditorProps {
  world?: World | undefined;
  worldId: string;
  map: WorldMap;
  maps?: WorldMap[] | undefined;
  onSelectMap?: ((mapId: string) => void) | undefined;
  onOpenAiFeature?: (() => void) | undefined;
  layers: MapLayer[];
  initialElements: MapElement[];
  entities: Entity[];
  onSaveElements?: ((elements: MapElement[]) => Promise<void>) | undefined;
  onSaveLayers?: ((layers: MapLayer[]) => Promise<void>) | undefined;
  onSaveSettings?: ((settings: MapSettings) => Promise<void>) | undefined;
  onCreateLayer?: ((name: string) => Promise<MapLayer | void>) | undefined;
  onCreateMap?: ((data: {
    name: string;
    width: number;
    height: number;
    file: File | null;
    backgroundColor?: string | undefined;
    gridType?: string | undefined;
  }) => Promise<WorldMap | void>) | undefined;
  onDeleteMap?: ((mapId: string) => Promise<void>) | undefined;
  onSelectEntity?: ((entityId: string) => void) | undefined;
  cursorTick?: string | undefined;
  disabled?: boolean | undefined;
}


export const MapEditor: React.FC<MapEditorProps> = ({
  world,
  worldId,
  map,
  maps,
  onSelectMap,
  onOpenAiFeature,
  layers: propLayers,
  initialElements,
  entities,
  onSaveElements,
  onSaveLayers,
  onSaveSettings,
  onCreateLayer,
  onCreateMap,
  onDeleteMap,
  onSelectEntity,
  cursorTick,
  disabled = false,
}) => {
  // Elements state
  const [elements, setElements] = useState<MapElement[]>(initialElements);
  const [layers, setLayers] = useState<MapLayer[]>(propLayers.length > 0 ? propLayers : [
    {
      id: 'default-layer',
      mapId: map.id,
      name: '基础图层',
      kind: 'base',
      sortOrder: 0,
      visible: true,
      opacity: 1,
      style: {},
    },
  ]);

  // Sync elements when initialElements changes (e.g. Map switched)
  useEffect(() => {
    setElements(initialElements);
  }, [initialElements, map.id]);

  // Settings & Presets
  const [settings, setSettings] = useState<MapSettings>(() => {
    const base = propLayers.find((l) => l.kind === 'base');
    const baseStyle = base?.style as Record<string, unknown> | undefined;
    const bg = (baseStyle?.backgroundColor as string) || DEFAULT_MAP_SETTINGS.backgroundColor;
    const gt = (baseStyle?.gridType as MapSettings['grid']['type'] | 'free' | undefined) || DEFAULT_MAP_SETTINGS.grid.type;
    const gz = typeof baseStyle?.gridSize === 'number' ? baseStyle.gridSize : DEFAULT_MAP_SETTINGS.grid.size;
    const gc = (baseStyle?.gridColor as string) || DEFAULT_MAP_SETTINGS.grid.color;
    const go = typeof baseStyle?.gridOpacity === 'number' ? baseStyle.gridOpacity : DEFAULT_MAP_SETTINGS.grid.opacity;
    const snapGrid = typeof baseStyle?.snapGrid === 'boolean' ? baseStyle.snapGrid : DEFAULT_MAP_SETTINGS.snap.grid;
    return {
      ...DEFAULT_MAP_SETTINGS,
      backgroundColor: bg,
      grid: {
        ...DEFAULT_MAP_SETTINGS.grid,
        type: gt === 'free' ? 'hex-flat' : gt,
        enabled: gt !== 'free',
        size: gz,
        color: gc,
        opacity: go,
      },
      snap: {
        ...DEFAULT_MAP_SETTINGS.snap,
        grid: snapGrid,
      },
    };
  });

  useEffect(() => {
    if (propLayers.length > 0) {
      setLayers(propLayers);
      const base = propLayers.find((l) => l.kind === 'base');
      if (base?.style && typeof base.style === 'object') {
        const bg = base.style.backgroundColor as string | undefined;
        const gt = base.style.gridType as MapSettings['grid']['type'] | 'free' | undefined;
        const gz = typeof base.style.gridSize === 'number' ? base.style.gridSize : undefined;
        const gc = base.style.gridColor as string | undefined;
        const go = typeof base.style.gridOpacity === 'number' ? base.style.gridOpacity : undefined;
        const snapGrid = typeof base.style.snapGrid === 'boolean' ? base.style.snapGrid : undefined;

        setSettings((prev) => ({
          ...prev,
          ...(bg ? { backgroundColor: bg } : {}),
          grid: {
            ...prev.grid,
            ...(gt ? { type: gt === 'free' ? 'hex-flat' : gt, enabled: gt !== 'free' } : {}),
            ...(gz !== undefined ? { size: gz } : {}),
            ...(gc !== undefined ? { color: gc } : {}),
            ...(go !== undefined ? { opacity: go } : {}),
          },
          snap: {
            ...prev.snap,
            ...(snapGrid !== undefined ? { grid: snapGrid } : {}),
          },
        }));
      }
    }
  }, [propLayers, map.id]);
  const [presets, setPresets] = useState<TilePreset[]>(DEFAULT_TILE_PRESETS);
  const [brushPreset, setBrushPreset] = useState<TilePreset>(DEFAULT_TILE_PRESETS[0]!);
  const [brushRadius, setBrushRadius] = useState<number>(1);

  // Editor interaction state
  const [currentTool, setCurrentTool] = useState<ToolType>(initialElements.length > 0 ? 'select' : 'tile');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isEditingVertices, setIsEditingVertices] = useState(false);
  const [activeLayerId, setActiveLayerId] = useState<string>(layers[0]?.id || 'default-layer');
  const [filterCategoryId, setFilterCategoryId] = useState<string | undefined>();
  const [cursorInfo, setCursorInfo] = useState<{ x: number; y: number; q?: number | undefined; r?: number | undefined }>({ x: 0, y: 0 });
  const [activeStamp, setActiveStamp] = useState<{ icon: string; label: string } | null>(null);

  // 左右侧栏折叠状态（响应式自适应，针对非全屏模式深度优化）
  const [showLeftSidebar, setShowLeftSidebar] = useState<boolean>(() => {
    if (typeof window !== 'undefined') return window.innerWidth >= 1200;
    return true;
  });
  const [showRightPanel, setShowRightPanel] = useState<boolean>(() => {
    if (typeof window !== 'undefined') return window.innerWidth >= 1380;
    return false;
  });

  // 当在画布上选中元素时，自动打开属性面板；取消全选时若屏幕不宽则自动收缩
  useEffect(() => {
    if (selectedIds.length > 0) {
      setShowRightPanel(true);
    }
  }, [selectedIds]);

  // If selection changes and doesn't contain exactly one editable element (region or path), exit vertex editing
  useEffect(() => {
    if (selectedIds.length !== 1) {
      setIsEditingVertices(false);
      return;
    }
    const sel = elements.find(e => e.id === selectedIds[0]);
    if (!sel || (sel.type !== 'region' && sel.type !== 'path')) {
      setIsEditingVertices(false);
    }
  }, [selectedIds, elements]);


  // Modals
  const [createMapOpen, setCreateMapOpen] = useState(false);
  const [gridGeneratorOpen, setGridGeneratorOpen] = useState(false);
  const [isWelcomeDismissed, setIsWelcomeDismissed] = useState(false);

  // Save status & debounce
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved');
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isInitialMount = useRef(true);

  // Clipboard for copy/paste
  const clipboardRef = useRef<MapElement[]>([]);

  // History Manager
  const historyRef = useRef<MapHistory>(new MapHistory(100));
  const [, setHistoryVersion] = useState(0);

  useEffect(() => {
    return historyRef.current.subscribe(() => {
      setHistoryVersion(v => v + 1);
    });
  }, []);

  // Settings save debounce
  const settingsTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Clear history, clipboard, selection and timeouts when map changes
  useEffect(() => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = null;
    }
    if (settingsTimeoutRef.current) {
      clearTimeout(settingsTimeoutRef.current);
      settingsTimeoutRef.current = null;
    }
    historyRef.current.clear();
    clipboardRef.current = [];
    setSelectedIds([]);
    setIsEditingVertices(false);
  }, [map.id]);

  const handleUpdateSettings = useCallback((newSettingsOrUpdater: MapSettings | ((prev: MapSettings) => MapSettings)) => {
    setSettings((prev) => {
      const next = typeof newSettingsOrUpdater === 'function' ? newSettingsOrUpdater(prev) : newSettingsOrUpdater;
      if (onSaveSettings) {
        if (settingsTimeoutRef.current) {
          clearTimeout(settingsTimeoutRef.current);
        }
        settingsTimeoutRef.current = setTimeout(() => {
          onSaveSettings(next).catch((err) => console.warn('Failed to save settings:', err));
        }, 800);
      }
      return next;
    });
  }, [onSaveSettings]);

  // Viewport (x, y, zoom)
  const [viewport, setViewport] = useState<ViewportState>({ x: 50, y: 50, zoom: 1 });

  // Center & Fit map initially
  useEffect(() => {
    const fit = calculateFitViewport(1200, 800, map.width, map.height, 60);
    setViewport(fit);
    setSelectedIds([]);
  }, [map.id, map.width, map.height]);

  // Debounced Auto-save (750ms)
  const triggerAutoSave = useCallback((newElements: MapElement[]) => {
    if (disabled || !onSaveElements) return;
    setSaveStatus('saving');

    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    saveTimeoutRef.current = setTimeout(async () => {
      try {
        await onSaveElements(newElements);
        setSaveStatus('saved');
      } catch (err) {
        console.error('Auto save failed:', err);
        setSaveStatus('error');
      }
    }, 750);
  }, [disabled, onSaveElements]);

  // Clean timeouts on unmount
  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
      if (settingsTimeoutRef.current) clearTimeout(settingsTimeoutRef.current);
    };
  }, []);

  // Elements Mutation Handlers with Undo/Redo tracking
  const handleCreateElements = useCallback((newElements: MapElement[]) => {
    const cmd = makeAddElementsCommand(newElements, setElements);
    historyRef.current.push(cmd);
    setElements(prev => {
      const next = [...prev, ...newElements];
      triggerAutoSave(next);
      return next;
    });
  }, [triggerAutoSave]);

  const handleUpdateElements = useCallback((updated: MapElement[]) => {
    const updatedIds = new Set(updated.map(u => u.id));
    const before = elements.filter(e => updatedIds.has(e.id));
    const cmd = makeUpdateElementsCommand(before, updated, setElements);
    historyRef.current.push(cmd);

    setElements(prev => {
      const updatedMap = new Map(updated.map(u => [u.id, u]));
      const next = prev.map(e => updatedMap.get(e.id) || e);
      triggerAutoSave(next);
      return next;
    });
  }, [elements, triggerAutoSave]);

  const handleVertexDragEnd = useCallback((element: MapElement, pointIndex: number, newPos: { x: number; y: number }) => {
    const rawPoints = (element.data.points as Array<{ x: number; y: number }>) || [];
    if (pointIndex < 0 || pointIndex >= rawPoints.length) return;

    const newPoints = [...rawPoints];
    newPoints[pointIndex] = newPos;

    const minX = Math.min(...newPoints.map(p => p.x));
    const minY = Math.min(...newPoints.map(p => p.y));
    const maxX = Math.max(...newPoints.map(p => p.x));
    const maxY = Math.max(...newPoints.map(p => p.y));

    const updated: MapElement = {
      ...element,
      transform: {
        ...element.transform,
        x: minX,
        y: minY,
        width: Math.max(10, maxX - minX),
        height: Math.max(10, maxY - minY),
      },
      data: {
        ...element.data,
        points: newPoints,
      },
    };
    handleUpdateElements([updated]);
  }, [handleUpdateElements]);

  const handleAddVertex = useCallback((element: MapElement, insertIndex: number, newPoint: { x: number; y: number }) => {
    const rawPoints = (element.data.points as Array<{ x: number; y: number }>) || [];
    const newPoints = [...rawPoints];
    newPoints.splice(insertIndex, 0, newPoint);

    const minX = Math.min(...newPoints.map(p => p.x));
    const minY = Math.min(...newPoints.map(p => p.y));
    const maxX = Math.max(...newPoints.map(p => p.x));
    const maxY = Math.max(...newPoints.map(p => p.y));

    const updated: MapElement = {
      ...element,
      transform: {
        ...element.transform,
        x: minX,
        y: minY,
        width: Math.max(10, maxX - minX),
        height: Math.max(10, maxY - minY),
      },
      data: {
        ...element.data,
        points: newPoints,
      },
    };
    handleUpdateElements([updated]);
  }, [handleUpdateElements]);

  const handleDeleteVertex = useCallback((element: MapElement, deleteIndex: number) => {
    const rawPoints = (element.data.points as Array<{ x: number; y: number }>) || [];
    const minPoints = element.type === 'region' ? 3 : 2;
    if (rawPoints.length <= minPoints) return;

    const newPoints = rawPoints.filter((_, i) => i !== deleteIndex);

    const minX = Math.min(...newPoints.map(p => p.x));
    const minY = Math.min(...newPoints.map(p => p.y));
    const maxX = Math.max(...newPoints.map(p => p.x));
    const maxY = Math.max(...newPoints.map(p => p.y));

    const updated: MapElement = {
      ...element,
      transform: {
        ...element.transform,
        x: minX,
        y: minY,
        width: Math.max(10, maxX - minX),
        height: Math.max(10, maxY - minY),
      },
      data: {
        ...element.data,
        points: newPoints,
      },
    };
    handleUpdateElements([updated]);
  }, [handleUpdateElements]);

  const handleDeleteSelected = useCallback(() => {
    if (selectedIds.length === 0) return;
    const toDelete = elements.filter(e => selectedIds.includes(e.id));
    const cmd = makeDeleteElementsCommand(toDelete, setElements);
    historyRef.current.push(cmd);

    setElements(prev => {
      const next = prev.filter(e => !selectedIds.includes(e.id));
      triggerAutoSave(next);
      return next;
    });
    setSelectedIds([]);
  }, [selectedIds, elements, triggerAutoSave]);

  const handleDeleteElements = useCallback((ids: string[]) => {
    if (ids.length === 0) return;
    const toDelete = elements.filter(e => ids.includes(e.id));
    const cmd = makeDeleteElementsCommand(toDelete, setElements);
    historyRef.current.push(cmd);

    setElements(prev => {
      const next = prev.filter(e => !ids.includes(e.id));
      triggerAutoSave(next);
      return next;
    });
    setSelectedIds(prev => prev.filter(id => !ids.includes(id)));
  }, [elements, triggerAutoSave]);

  const handleDuplicateSelected = useCallback(() => {
    if (selectedIds.length === 0) return;
    const toDuplicate = elements.filter(e => selectedIds.includes(e.id));
    const duplicated: MapElement[] = toDuplicate.map(e => ({
      ...e,
      id: `${e.type}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      transform: {
        ...e.transform,
        x: e.transform.x + 25,
        y: e.transform.y + 25,
      },
    }));

    handleCreateElements(duplicated);
    setSelectedIds(duplicated.map(d => d.id));
  }, [selectedIds, elements, handleCreateElements]);

  // Copy / Paste
  const handleCopy = useCallback(() => {
    if (selectedIds.length === 0) return;
    clipboardRef.current = elements.filter(e => selectedIds.includes(e.id));
  }, [selectedIds, elements]);

  const handlePaste = useCallback(() => {
    if (clipboardRef.current.length === 0) return;
    const pasted: MapElement[] = clipboardRef.current.map(e => ({
      ...e,
      id: `${e.type}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      transform: {
        ...e.transform,
        x: e.transform.x + 30,
        y: e.transform.y + 30,
      },
    }));

    handleCreateElements(pasted);
    setSelectedIds(pasted.map(p => p.id));
  }, [handleCreateElements]);

  // Undo / Redo
  const handleUndo = useCallback(() => {
    if (historyRef.current.undo()) {
      // Trigger save of current state
      setTimeout(() => {
        setElements(curr => {
          triggerAutoSave(curr);
          return curr;
        });
      }, 50);
    }
  }, [triggerAutoSave]);

  const handleRedo = useCallback(() => {
    if (historyRef.current.redo()) {
      setTimeout(() => {
        setElements(curr => {
          triggerAutoSave(curr);
          return curr;
        });
      }, 50);
    }
  }, [triggerAutoSave]);

  // Keyboard Shortcuts (Section 4 & 8)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeTag = (document.activeElement as HTMLElement)?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') {
        return;
      }

      // Undo / Redo
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }

      // Copy / Paste / Duplicate
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        handleCopy();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v') {
        e.preventDefault();
        handlePaste();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        handleDuplicateSelected();
        return;
      }

      // Select All in current layer
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        const layerElements = elements.filter(el => el.layerId === activeLayerId).map(el => el.id);
        setSelectedIds(layerElements);
        return;
      }

      // Delete
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        handleDeleteSelected();
        return;
      }

      // Escape -> deselect
      if (e.key === 'Escape') {
        setSelectedIds([]);
        return;
      }

      // Tool Shortcuts
      switch (e.key.toLowerCase()) {
        case 'v': setCurrentTool('select'); break;
        case 'h': setCurrentTool('hand'); break;
        case 'b':
          if (e.shiftKey) setCurrentTool('brush');
          else setCurrentTool('tile');
          break;
        case 'e': setCurrentTool('eraser'); break;
        case 't': setCurrentTool('text'); break;
        case 's': setCurrentTool('shape'); break;
        case 'i': setCurrentTool('image'); break;
        case 'm': setCurrentTool('marker'); break;
        case 'r': setCurrentTool('region'); break;
        case 'p': setCurrentTool('path'); break;
        case '[': setShowLeftSidebar(v => !v); break;
        case ']': setShowRightPanel(v => !v); break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    handleUndo,
    handleRedo,
    handleCopy,
    handlePaste,
    handleDuplicateSelected,
    handleDeleteSelected,
    elements,
    activeLayerId,
  ]);

  // Categories list
  const categories: MapCategory[] = useMemo(() => [
    { id: 'cat-terrain', worldId, name: '地形 (Terrain)', color: '#38a169' },
    { id: 'cat-politics', worldId, name: '势力政治 (Politics)', color: '#e53e3e' },
    { id: 'cat-civilization', worldId, name: '文明据点 (Civilization)', color: '#3182ce' },
    { id: 'cat-climate', worldId, name: '气候分布 (Climate)', color: '#d69e2e' },
    { id: 'cat-danger', worldId, name: '危险禁地 (Danger)', color: '#805ad5' },
  ], [worldId]);

  // Layer handlers
  const handleToggleLayerVisible = (layerId: string) => {
    setLayers(prev => prev.map(l => l.id === layerId ? { ...l, visible: !l.visible } : l));
  };

  const handleCreateLayer = async (name: string) => {
    if (onCreateLayer) {
      try {
        const created = await onCreateLayer(name);
        if (created) {
          setLayers(prev => [...prev, created]);
          setActiveLayerId(created.id);
          return;
        }
      } catch (err) {
        console.error('Failed to create layer via backend:', err);
      }
    }
    const newLayerId = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `00000000-0000-4000-8000-${Date.now().toString(16).padStart(12, '0')}`;
    const newLayer: MapLayer = {
      id: newLayerId,
      mapId: map.id,
      name,
      kind: 'overlay',
      sortOrder: layers.length,
      visible: true,
      opacity: 1,
      style: {},
    };
    setLayers(prev => [...prev, newLayer]);
    setActiveLayerId(newLayer.id);
  };

  const handleDeleteLayer = (layerId: string) => {
    if (layers.length <= 1) return;
    setLayers(prev => prev.filter(l => l.id !== layerId));
    if (activeLayerId === layerId) {
      setActiveLayerId(layers[0]?.id || 'default-layer');
    }
  };

  const handleFocusElement = useCallback((elementId: string) => {
    const target = elements.find(e => e.id === elementId);
    if (!target) return;
    setSelectedIds([target.id]);

    const zoom = Math.max(1.5, viewport.zoom);
    const centerX = Math.round(1200 / 2 - target.transform.x * zoom);
    const centerY = Math.round(800 / 2 - target.transform.y * zoom);
    setViewport({ x: centerX, y: centerY, zoom });
  }, [elements, viewport.zoom]);

  const handlePlaceImage = useCallback((imageUrl: string, name = '图片要素') => {
    const worldCenterX = Math.round((1200 / 2 - viewport.x) / viewport.zoom);
    const worldCenterY = Math.round((800 / 2 - viewport.y) / viewport.zoom);
    const newImage: MapElement = {
      id: `image-${Date.now().toString(36)}`,
      mapId: map.id,
      layerId: activeLayerId || layers[0]?.id || 'default',
      type: 'image',
      transform: {
        x: worldCenterX,
        y: worldCenterY,
        width: 140,
        height: 140,
        rotation: 0,
      },
      style: {},
      data: {
        imageUrl,
        name,
      },
      visible: true,
      locked: false,
      zIndex: 12,
    };
    handleCreateElements([newImage]);
    setSelectedIds([newImage.id]);
  }, [viewport, map.id, activeLayerId, layers, handleCreateElements]);

  const handlePlaceMarker = useCallback((icon: string, label: string) => {
    setActiveStamp({ icon, label });
    setCurrentTool('marker');

    // 计算视口中心并带有网格化错落步进（水平72px、垂直80px），彻底避免新地标与前一个地标及其标签胶囊发生物理重合
    const markersCount = elements.filter(e => e.type === 'marker').length;
    const col = markersCount % 4;
    const row = Math.floor(markersCount / 4) % 3;
    const staggerX = (col - 1.5) * 72;
    const staggerY = (row - 1) * 80;
    const worldCenterX = Math.round((1200 / 2 - viewport.x) / viewport.zoom) + staggerX;
    const worldCenterY = Math.round((800 / 2 - viewport.y) / viewport.zoom) + staggerY;

    const tokenColorMap: Record<string, string> = {
      '🏰': '#b45309', // 主城要塞 - 金棕
      '⛺': '#15803d', // 营地驿站 - 林绿
      '⚔️': '#dc2626', // 古代战场 - 铁血红
      '⚓': '#0284c7', // 港口码头 - 海洋蓝
      '🏔': '#64748b', // 高峰隘口 - 霜岩灰
      '🌲': '#166534', // 隐秘树海 - 深松绿
      '🏛': '#7c3aed', // 远古遗迹 - 秘术紫
      '💎': '#06b6d4', // 资源矿区 - 水晶青
      '💀': '#991b1b', // 危险禁地 - 猩红
      '⛩': '#ea580c', // 圣所神殿 - 朱砂橙
    };
    const defaultColor = tokenColorMap[icon] || '#d97706';

    const newMarker: MapElement = {
      id: `marker-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      mapId: map.id,
      layerId: activeLayerId || layers[0]?.id || 'default',
      type: 'marker',
      transform: {
        x: worldCenterX,
        y: worldCenterY,
        width: 36,
        height: 36,
        rotation: 0,
      },
      style: { fillColor: defaultColor },
      data: { icon, label },
      visible: true,
      locked: false,
      zIndex: 15,
    };
    handleCreateElements([newMarker]);
    setSelectedIds([newMarker.id]);
  }, [viewport, map.id, activeLayerId, layers, elements, handleCreateElements]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', width: '100%', background: 'var(--bg-canvas)', overflow: 'hidden', color: 'var(--text-primary)' }}>
      {/* 1. Top Toolbar */}
      <MapToolbar
        mapName={map.name}
        maps={maps}
        activeMapId={map.id}
        onSelectMap={onSelectMap}
        onDeleteMap={onDeleteMap}
        onOpenAiFeature={onOpenAiFeature}
        currentTool={currentTool}
        saveStatus={saveStatus}
        canUndo={historyRef.current.canUndo()}
        canRedo={historyRef.current.canRedo()}
        viewport={viewport}
        settings={settings}
        elements={elements}
        entities={entities}
        showLeftSidebar={showLeftSidebar}
        onToggleLeftSidebar={() => setShowLeftSidebar((v) => !v)}
        showRightPanel={showRightPanel}
        onToggleRightPanel={() => setShowRightPanel((v) => !v)}
        onSelectTool={setCurrentTool}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onZoomIn={() => setViewport((v) => ({ ...v, zoom: Math.min(8, v.zoom * 1.25) }))}
        onZoomOut={() => setViewport((v) => ({ ...v, zoom: Math.max(0.1, v.zoom * 0.8) }))}
        onZoomReset={() => setViewport({ x: 50, y: 50, zoom: 1 })}
        onFitScreen={() => {
          const fit = calculateFitViewport(1200, 800, map.width, map.height, 60);
          setViewport(fit);
        }}
        onToggleGrid={() => handleUpdateSettings((s) => ({ ...s, grid: { ...s.grid, enabled: !s.grid.enabled } }))}
        onToggleSnap={() => handleUpdateSettings((s) => ({ ...s, snap: { ...s.snap, grid: !s.snap.grid } }))}
        onOpenGridGenerator={() => setGridGeneratorOpen(true)}
        onOpenNewMap={() => setCreateMapOpen(true)}
        onFocusElement={handleFocusElement}
        brushRadius={brushRadius}
        onSelectBrushRadius={setBrushRadius}
      />

      {/* 2. Main Middle Workspace (Three Columns with Collapsible Sidebars) */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          overflow: 'hidden',
          position: 'relative',
          minWidth: 0,
          minHeight: 0,
        }}
      >
        {/* Left Sidebar: Tools, Presets, Layers, Categories */}
        {showLeftSidebar && (
          <ToolSidebar
            currentTool={currentTool}
            brushPreset={brushPreset}
            brushRadius={brushRadius}
            presets={presets}
            layers={layers}
            activeLayerId={activeLayerId}
            categories={categories}
            filterCategoryId={filterCategoryId}
            entities={entities}
            activeStamp={activeStamp}
            onSelectTool={setCurrentTool}
            onSelectBrushPreset={setBrushPreset}
            onSelectBrushRadius={setBrushRadius}
            onSelectLayer={setActiveLayerId}
            onToggleLayerVisible={handleToggleLayerVisible}
            onCreateLayer={handleCreateLayer}
            onDeleteLayer={handleDeleteLayer}
            onSelectCategoryFilter={setFilterCategoryId}
            onSelectAllInCategory={(catId) => {
              const ids = elements.filter((e) => e.categoryId === catId).map((e) => e.id);
              setSelectedIds(ids);
            }}
            onAddPreset={(p) => setPresets((prev) => [...prev, p])}
            onSelectEntity={onSelectEntity}
            onPlaceImage={handlePlaceImage}
            onPlaceMarker={handlePlaceMarker}
            onSelectStamp={(stamp) => {
              setActiveStamp(stamp);
              setCurrentTool('marker');
            }}
          />
        )}

        {/* Center Canvas */}
        <div style={{ flex: 1, height: '100%', position: 'relative', minWidth: 0, overflow: 'hidden' }}>
          <MapCanvas
            map={map}
            layers={layers}
            elements={elements}
            settings={settings}
            tool={currentTool}
            viewport={viewport}
            selectedIds={selectedIds}
            brushPreset={brushPreset}
            brushRadius={brushRadius}
            activeLayerId={activeLayerId}
            activeStamp={activeStamp}
            filterCategoryId={filterCategoryId}
            isEditingVertices={isEditingVertices}
            onSelectElements={setSelectedIds}
            onUpdateElements={handleUpdateElements}
            onCreateElements={handleCreateElements}
            onViewportChange={setViewport}
            onVertexDragEnd={handleVertexDragEnd}
            onAddVertex={handleAddVertex}
            onDeleteVertex={handleDeleteVertex}
            onDeleteElements={handleDeleteElements}
            onOpenEntityDetail={onSelectEntity}
            onCursorMove={(worldCoords, gridCoords) => {
              setCursorInfo({
                x: Math.round(worldCoords.x),
                y: Math.round(worldCoords.y),
                q: gridCoords?.q,
                r: gridCoords?.r,
              });
            }}
          />

          {/* 空画布极简引导卡片 */}
          {elements.length === 0 && !isWelcomeDismissed && (
            <div
              style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-lg)',
                padding: '28px 36px',
                maxWidth: '460px',
                textAlign: 'center',
                boxShadow: '0 12px 32px rgba(0,0,0,0.12)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '12px',
                zIndex: 10,
                pointerEvents: 'auto',
              }}
            >
              {/* 右上角关闭按钮 */}
              <button
                type="button"
                onClick={() => setIsWelcomeDismissed(true)}
                style={{
                  position: 'absolute',
                  top: '10px',
                  right: '12px',
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--text-tertiary)',
                  fontSize: '16px',
                  cursor: 'pointer',
                  padding: '4px',
                  lineHeight: 1,
                }}
                title="关闭引导提示"
              >
                ✕
              </button>

              <div style={{ fontSize: '32px' }}>🧭</div>
              <div style={{ fontWeight: 600, fontSize: '15px', color: 'var(--text-primary)' }}>
                欢迎使用世界地图工作台
              </div>
              <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.6 }}>
                新地图画布已准备就绪。您可以一键铺设基础网格快速起步，或在左侧挑选地块预设，使用笔刷自由绘制大陆轮廓。
              </p>
              <div style={{ display: 'flex', gap: '10px', marginTop: '4px', flexWrap: 'wrap', justifyContent: 'center' }}>
                <button
                  type="button"
                  onClick={() => {
                    setIsWelcomeDismissed(true);
                    setGridGeneratorOpen(true);
                  }}
                  className="btn btn-gold btn-sm"
                  style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12.5px', padding: '6px 14px' }}
                >
                  <span>⚡</span>
                  <span>一键铺设网格地块</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsWelcomeDismissed(true);
                    setCurrentTool('brush');
                  }}
                  className="btn btn-secondary btn-sm"
                  style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12.5px', padding: '6px 14px' }}
                >
                  <span>🖌</span>
                  <span>切换自由笔刷</span>
                </button>
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginTop: '2px' }}>
                按住 [Space+拖拽] 平移画布 · 滚轮缩放 · 按 [ 和 ] 快速收放侧栏
              </div>
            </div>
          )}
        </div>

        {/* Right Sidebar: Property Panel */}
        {showRightPanel && (
          <PropertyPanel
            map={map}
            selectedElements={elements.filter((e) => selectedIds.includes(e.id))}
            settings={settings}
            categories={categories}
            entities={entities}
            isEditingVertices={isEditingVertices}
            onToggleEditVertices={setIsEditingVertices}
            onUpdateElement={(updated) => handleUpdateElements([updated])}
            onUpdateSettings={handleUpdateSettings}
            onDeleteSelected={handleDeleteSelected}
            onDuplicateSelected={handleDuplicateSelected}
            onOpenEntityDetail={onSelectEntity}
            onClose={() => setShowRightPanel(false)}
          />
        )}
      </div>

      {/* 3. Bottom Status Bar */}
      <div className="h-6 bg-neutral-900 border-t border-neutral-800 px-3 flex items-center justify-between text-[11px] text-neutral-400 select-none shrink-0 font-mono">
        <div className="flex items-center space-x-4">
          <span>坐标: ({cursorInfo.x}, {cursorInfo.y})</span>
          {cursorInfo.q !== undefined && cursorInfo.r !== undefined && (
            <span className="text-blue-400">Grid: (q:{cursorInfo.q}, r:{cursorInfo.r})</span>
          )}
          <span>缩放: {Math.round(viewport.zoom * 100)}%</span>
          {cursorTick !== undefined && (
            <span className="text-amber-400 font-medium" title="当前世界纪年游标时间">⏱ 游标: {cursorTick} tick</span>
          )}
        </div>
        <div className="flex items-center space-x-3">
          <span>当前图层: {layers.find(l => l.id === activeLayerId)?.name || '基础'}</span>
          <span>元素数量: {elements.length}</span>
          <span className="text-neutral-500">[Space+拖拽] 平移 | [滚轮] 缩放</span>
        </div>
      </div>

      {/* Modals */}
      <CreateMapModal
        isOpen={createMapOpen}
        onClose={() => setCreateMapOpen(false)}
        existingMaps={maps}
        onCreate={async (data) => {
          if (onCreateMap) {
            await onCreateMap({
              name: data.name,
              width: data.width,
              height: data.height,
              file: data.file,
              backgroundColor: data.backgroundColor,
              gridType: data.gridType,
            });
            if (data.backgroundColor !== 'transparent') {
              handleUpdateSettings((s) => ({ ...s, backgroundColor: data.backgroundColor }));
            }
          }
        }}
      />

      <GridGeneratorModal
        isOpen={gridGeneratorOpen}
        mapId={map.id}
        activeLayerId={activeLayerId}
        mapWidth={map.width}
        mapHeight={map.height}
        presets={presets}
        onClose={() => setGridGeneratorOpen(false)}
        onGenerate={handleCreateElements}
      />
    </div>
  );
};
