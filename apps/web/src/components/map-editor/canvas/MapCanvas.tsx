'use client';

import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { Stage, Layer, Rect, Line, Circle, Text, Group, Shape } from 'react-konva';
import type Konva from 'konva';
import type {
  WorldMap,
  MapLayer,
  MapElement,
  MapSettings,
  TilePreset,
  TileData,
  RegionData,
  RegionTile,
} from '../../../lib/types';
import type { ToolType, ViewportState, SnapGuide } from '../types';
import { GridRenderer } from './GridRenderer';
import { ElementRenderer } from './ElementRenderer';
import { SelectionTransformer } from './SelectionTransformer';
import {
  screenToWorld,
  worldToScreen,
  getVisibleWorldBounds,
  calculateZoomAtPointer,
} from '../utils/viewport';
import { computeSnap } from '../utils/snapping';
import { snapToHexGrid } from '../grid/HexGrid';
import { snapToSquareGrid } from '../grid/SquareGrid';
import { snapToOctagonGrid, getOctagonCorners, getSquareGapCorners } from '../utils/octagon';
import { rectIntersectsRect } from '../utils/geometry';
import {
  evenQToPixel,
  pixelToEvenQ,
  evenQToAxial,
  axialToEvenQ,
  evenRToPixel,
  pixelToEvenR,
  evenRToAxial,
  axialToEvenR,
  getHexesInRange,
  getHexFlatCorners,
  getHexPointyCorners,
} from '../utils/hex';

interface MapCanvasProps {
  map: WorldMap;
  layers: MapLayer[];
  elements: MapElement[];
  settings: MapSettings;
  tool: ToolType;
  viewport: ViewportState;
  selectedIds: string[];
  brushPreset: TilePreset;
  brushRadius: number;
  activeLayerId: string;
  activeStamp?: { icon: string; label: string } | null | undefined;
  filterCategoryId?: string | undefined;
  isEditingVertices?: boolean | undefined;
  onSelectElements: (ids: string[]) => void;
  onUpdateElements: (elements: MapElement[]) => void;
  onCreateElements: (elements: MapElement[]) => void;
  onViewportChange: (viewport: ViewportState) => void;
  onCursorMove?: ((worldCoords: { x: number; y: number }, gridCoords?: { q?: number | undefined; r?: number | undefined } | undefined) => void) | undefined;
  onVertexDragEnd?: ((element: MapElement, pointIndex: number, newPos: { x: number; y: number }) => void) | undefined;
  onAddVertex?: ((element: MapElement, insertIndex: number, newPoint: { x: number; y: number }) => void) | undefined;
  onDeleteVertex?: ((element: MapElement, deleteIndex: number) => void) | undefined;
  onDeleteElements?: ((ids: string[]) => void) | undefined;
  onOpenEntityDetail?: ((entityId: string) => void) | undefined;
}


export const MapCanvas: React.FC<MapCanvasProps> = ({
  map,
  layers,
  elements,
  settings,
  tool,
  viewport,
  selectedIds,
  brushPreset,
  brushRadius,
  activeLayerId,
  activeStamp,
  filterCategoryId,
  isEditingVertices = false,
  onSelectElements,
  onUpdateElements,
  onCreateElements,
  onViewportChange,
  onCursorMove,
  onVertexDragEnd,
  onAddVertex,
  onDeleteVertex,
  onDeleteElements,
  onOpenEntityDetail,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Konva.Stage | null>(null);

  const [containerSize, setContainerSize] = useState({ width: 1200, height: 800 });
  const [isSpacePressed, setIsSpacePressed] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });

  // Selection Marquee Box
  const [selectionBox, setSelectionBox] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null);

  // Region / Path drawing draft points
  const [drawingPoints, setDrawingPoints] = useState<Array<{ x: number; y: number }>>([]);

  // Snapping guides
  const [snapGuides, setSnapGuides] = useState<SnapGuide[]>([]);

  // Brush dragging active
  const [isBrushing, setIsBrushing] = useState(false);
  const [brushHoverPos, setBrushHoverPos] = useState<{ x: number; y: number } | null>(null);
  const lastBrushPosRef = useRef<{ x: number; y: number } | null>(null);

  // Drag and drop hover preview state
  const [dragOverPos, setDragOverPos] = useState<{ x: number; y: number; kind?: 'octagon' | 'square_gap' } | null>(null);

  // Interactive cursor world position (for stamp and preview)
  const [cursorWorldPos, setCursorWorldPos] = useState<{ x: number; y: number } | null>(null);

  // Resize observer for container
  useEffect(() => {
    if (!containerRef.current) return;
    const updateSize = () => {
      if (containerRef.current) {
        setContainerSize({
          width: containerRef.current.clientWidth || 1200,
          height: containerRef.current.clientHeight || 800,
        });
      }
    };
    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  // Keyboard Space listener for Pan
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat && (e.target as HTMLElement).tagName !== 'INPUT' && (e.target as HTMLElement).tagName !== 'TEXTAREA') {
        setIsSpacePressed(true);
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setIsSpacePressed(false);
        setIsPanning(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // Visible viewport bounding box for culling
  const visibleBounds = useMemo(() => {
    return getVisibleWorldBounds(containerSize.width, containerSize.height, viewport, 150);
  }, [containerSize, viewport]);

  // Filter elements by layer visibility and category
  const layerMap = useMemo(() => new Map(layers.map(l => [l.id, l])), [layers]);

  const visibleElements = useMemo(() => {
    return elements.filter(el => {
      const layer = layerMap.get(el.layerId);
      if (layer && !layer.visible) return false;
      if (filterCategoryId && el.categoryId !== filterCategoryId) return false;
      // Viewport culling
      const { x, y, width = 60, height = 60 } = el.transform;
      return rectIntersectsRect(visibleBounds, { x: x - width / 2, y: y - height / 2, width, height });
    }).sort((a, b) => (a.zIndex ?? 0) - (b.zIndex ?? 0));
  }, [elements, layerMap, filterCategoryId, visibleBounds]);

  // Wheel Zoom centered at pointer
  const handleWheel = useCallback((e: Konva.KonvaEventObject<WheelEvent>) => {
    e.evt.preventDefault();
    const stage = stageRef.current;
    if (!stage) return;

    const pointer = stage.getPointerPosition();
    if (!pointer) return;

    const zoomFactor = e.evt.deltaY < 0 ? 1.12 : 0.88;
    const newViewport = calculateZoomAtPointer(pointer, viewport, zoomFactor);
    onViewportChange(newViewport);
  }, [viewport, onViewportChange]);

  // Helper to map brushRadius to ringCount
  const getRingCount = useCallback((radius: number) => {
    if (radius <= 1) return 0;
    if (radius <= 3) return 1;
    if (radius <= 5) return 2;
    return 3;
  }, []);

  // Calculate candidate cells covered by brush at world position
  const getBrushCellsAt = useCallback((worldPos: { x: number; y: number }) => {
    const { grid } = settings;
    const ringCount = getRingCount(brushRadius);
    const cells: Array<{ x: number; y: number; key: string; grid?: Record<string, unknown> }> = [];

    if (grid.enabled && grid.type === 'hex-flat') {
      const centerCoord = pixelToEvenQ(worldPos.x, worldPos.y, grid.size, grid.offsetX, grid.offsetY);
      const centerAxial = evenQToAxial(centerCoord.col, centerCoord.row);
      const axials = getHexesInRange(centerAxial, ringCount);
      for (const ax of axials) {
        const eq = axialToEvenQ(ax);
        const pt = evenQToPixel(eq.col, eq.row, grid.size, grid.offsetX, grid.offsetY);
        cells.push({
          x: pt.x,
          y: pt.y,
          key: `hex-flat_${eq.col}_${eq.row}`,
          grid: { q: eq.col, r: eq.row, row: eq.row, column: eq.col },
        });
      }
    } else if (grid.enabled && grid.type === 'hex-pointy') {
      const centerCoord = pixelToEvenR(worldPos.x, worldPos.y, grid.size, grid.offsetX, grid.offsetY);
      const centerAxial = evenRToAxial(centerCoord.col, centerCoord.row);
      const axials = getHexesInRange(centerAxial, ringCount);
      for (const ax of axials) {
        const er = axialToEvenR(ax);
        const pt = evenRToPixel(er.col, er.row, grid.size, grid.offsetX, grid.offsetY);
        cells.push({
          x: pt.x,
          y: pt.y,
          key: `hex-pointy_${er.col}_${er.row}`,
          grid: { q: er.col, r: er.row, row: er.row, column: er.col },
        });
      }
    } else if (grid.enabled && grid.type === 'square') {
      const snapped = snapToSquareGrid(worldPos.x, worldPos.y, grid.size, grid.gap, grid.offsetX, grid.offsetY);
      const step = grid.size + grid.gap;
      for (let dx = -ringCount; dx <= ringCount; dx++) {
        for (let dy = -ringCount; dy <= ringCount; dy++) {
          if (Math.hypot(dx, dy) <= ringCount + 0.5) {
            const cx = snapped.x + dx * step;
            const cy = snapped.y + dy * step;
            const col = Math.round((cx - grid.offsetX - grid.size / 2) / step);
            const row = Math.round((cy - grid.offsetY - grid.size / 2) / step);
            cells.push({
              x: cx,
              y: cy,
              key: `square_${col}_${row}`,
              grid: { row, column: col },
            });
          }
        }
      }
    } else if (grid.enabled && grid.type === 'octagon') {
      const inradius = grid.size * Math.cos(Math.PI / 8);
      const step = inradius * 2 + grid.gap;
      const snapped = snapToOctagonGrid(worldPos.x, worldPos.y, grid.size, grid.gap, grid.offsetX, grid.offsetY);

      if (snapped.kind === 'square_gap' && ringCount === 0) {
        cells.push({
          x: snapped.point.x,
          y: snapped.point.y,
          key: snapped.key,
          isOctagonGap: true,
          grid: { row: snapped.row, column: snapped.col },
        } as any);
      } else {
        for (let dx = -ringCount; dx <= ringCount; dx++) {
          for (let dy = -ringCount; dy <= ringCount; dy++) {
            if (Math.hypot(dx, dy) <= ringCount + 0.5) {
              const cx = (snapped.kind === 'square_gap' ? Math.round((worldPos.x - grid.offsetX) / step) * step + grid.offsetX : snapped.point.x) + dx * step;
              const cy = (snapped.kind === 'square_gap' ? Math.round((worldPos.y - grid.offsetY) / step) * step + grid.offsetY : snapped.point.y) + dy * step;
              const col = Math.round((cx - grid.offsetX) / step);
              const row = Math.round((cy - grid.offsetY) / step);
              cells.push({
                x: cx,
                y: cy,
                key: `octagon_${col}_${row}`,
                isOctagonGap: false,
                grid: { row, column: col },
              } as any);

              if (ringCount > 0) {
                cells.push({
                  x: cx + step / 2,
                  y: cy + step / 2,
                  key: `octagon_gap_${col}_${row}`,
                  isOctagonGap: true,
                  grid: { row, column: col },
                } as any);
              }
            }
          }
        }
        if (snapped.kind === 'square_gap') {
          cells.push({
            x: snapped.point.x,
            y: snapped.point.y,
            key: snapped.key,
            isOctagonGap: true,
            grid: { row: snapped.row, column: snapped.col },
          } as any);
        }
      }
    } else {
      // 自由无网格涂抹
      const key = `free_${Math.round(worldPos.x / 20)}_${Math.round(worldPos.y / 20)}`;
      cells.push({ x: worldPos.x, y: worldPos.y, key });
    }

    return cells;
  }, [settings, brushRadius, getRingCount]);

  // Build fast spatial & grid index of tile elements
  const tileIndex = useMemo(() => {
    const gridKeyMap = new Map<string, MapElement>();
    const tiles: MapElement[] = [];

    for (const el of elements) {
      if (el.type !== 'tile') continue;
      tiles.push(el);

      const g = el.data?.grid as Record<string, unknown> | undefined;
      if (g) {
        const col = g.column ?? g.q;
        const row = g.row ?? g.r;
        if (col !== undefined && row !== undefined) {
          const hexType = (el.data?.hexType as string) || (el.data?.shape === 'square' ? 'square' : 'hex-flat');
          gridKeyMap.set(`${hexType}_${col}_${row}`, el);
          gridKeyMap.set(`${col}_${row}`, el);
        }
      }
      gridKeyMap.set(`pos_${Math.round(el.transform.x)}_${Math.round(el.transform.y)}`, el);
    }

    return { gridKeyMap, tiles };
  }, [elements]);

  // High-performance batch brush painting for continuous smooth strokes
  const paintStroke = useCallback((points: Array<{ x: number; y: number }>) => {
    if (points.length === 0) return;

    const isEraser = tool === 'eraser';
    const eraseColor = settings.backgroundColor || '#18191c';
    const layerId = activeLayerId || layers[0]?.id || 'default';
    const fillColor = isEraser ? eraseColor : (brushPreset.fill.type === 'color' ? brushPreset.fill.color : '#386641');
    const strokeColor = isEraser ? eraseColor : (brushPreset.strokeColor || '#284d30');
    const strokeWidth = isEraser ? 0 : (brushPreset.strokeWidth ?? 1);
    const { grid } = settings;
    const distThreshold = (grid.size || 40) * 0.75;

    // Collect and deduplicate all cells touched by the stroke
    const cellMap = new Map<string, { x: number; y: number; key: string; grid?: Record<string, unknown> }>();
    for (const pt of points) {
      const cells = getBrushCellsAt(pt);
      for (const cell of cells) {
        if (!cellMap.has(cell.key)) {
          cellMap.set(cell.key, cell);
        }
      }
    }

    const toUpdate: MapElement[] = [];
    const toCreate: MapElement[] = [];
    const alreadyProcessedTileIds = new Set<string>();

    for (const cell of cellMap.values()) {
      // 1. Grid key exact match
      let existing = tileIndex.gridKeyMap.get(cell.key);

      // 2. Center coordinates exact match
      if (!existing) {
        existing = tileIndex.gridKeyMap.get(`pos_${Math.round(cell.x)}_${Math.round(cell.y)}`);
      }

      // 3. Fallback distance match
      if (!existing) {
        existing = tileIndex.tiles.find(
          (t) => Math.hypot(t.transform.x - cell.x, t.transform.y - cell.y) < distThreshold
        );
      }

      if (existing) {
        if (alreadyProcessedTileIds.has(existing.id)) continue;
        alreadyProcessedTileIds.add(existing.id);

        if (isEraser) {
          if (existing.style.fillColor !== eraseColor || existing.categoryId) {
            toUpdate.push({
              ...existing,
              style: {
                ...existing.style,
                fillColor: eraseColor,
                strokeColor: eraseColor,
                strokeWidth: 0,
              },
              data: {
                ...existing.data,
                fill: { type: 'color', color: eraseColor },
              },
              categoryId: undefined,
            });
          }
        } else if (existing.style.fillColor !== fillColor || existing.categoryId !== brushPreset.category) {
          toUpdate.push({
            ...existing,
            style: {
              ...existing.style,
              fillColor,
              strokeColor,
              strokeWidth,
            },
            data: {
              ...existing.data,
              fill: brushPreset.fill,
            },
            categoryId: brushPreset.category || existing.categoryId,
          });
        }
      } else if (!isEraser) {
        const isPointy = grid.enabled && grid.type === 'hex-pointy';
        const isFlat = grid.enabled && grid.type === 'hex-flat';
        const isSquare = grid.enabled && grid.type === 'square';
        const isOctagon = grid.enabled && grid.type === 'octagon';

        let shape: TileData['shape'] = 'hexagon';
        let w = (grid.size || 40) * 2;
        let h = Math.sqrt(3) * (grid.size || 40);

        if (isOctagon) {
          const octSize = (grid.size || 40) * 2 * Math.cos(Math.PI / 8);
          w = octSize;
          h = octSize;
          if ((cell as any).isOctagonGap) {
            shape = 'square';
          } else {
            shape = 'octagon';
          }
        } else if (isSquare) {
          shape = 'square';
          w = grid.size || 40;
          h = grid.size || 40;
        } else if (isPointy) {
          shape = 'hexagon';
          w = Math.sqrt(3) * (grid.size || 40);
          h = (grid.size || 40) * 2;
        } else if (isFlat) {
          shape = 'hexagon';
          w = (grid.size || 40) * 2;
          h = Math.sqrt(3) * (grid.size || 40);
        } else {
          shape = brushPreset.shape || 'hexagon';
          w = (grid.size || 40) * 2;
          h = (grid.size || 40) * 2;
        }

        toCreate.push({
          id: `tile-brush-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          mapId: map.id,
          layerId,
          type: 'tile',
          transform: {
            x: cell.x,
            y: cell.y,
            width: w,
            height: h,
            rotation: 0,
          },
          style: {
            fillColor,
            fillOpacity: 1,
            strokeColor,
            strokeWidth,
            strokeStyle: 'solid',
          },
          data: {
            shape,
            isOctagonGap: Boolean((cell as any).isOctagonGap),
            hexType: isPointy ? 'hex-pointy' : 'hex-flat',
            grid: cell.grid,
            fill: brushPreset.fill,
          },
          categoryId: brushPreset.category,
          visible: true,
          locked: false,
          zIndex: 1,
        });
      }
    }

    // 擦除时若覆盖非地块独立要素（标记、图形、文本、区域、路径），一并删除
    if (isEraser && onDeleteElements) {
      const eraserRadius = (brushRadius || 1) * (settings.grid?.size || 40);
      const toDeleteNonTiles = elements.filter((el) => {
        if (el.type === 'tile') return false;
        const { x, y } = el.transform;
        return points.some((pt) => Math.hypot(x - pt.x, y - pt.y) <= eraserRadius);
      });
      if (toDeleteNonTiles.length > 0) {
        onDeleteElements(toDeleteNonTiles.map((el) => el.id));
      }
    }

    if (toUpdate.length > 0) {
      onUpdateElements(toUpdate);
    }
    if (toCreate.length > 0) {
      onCreateElements(toCreate);
    }
  }, [
    tool,
    activeLayerId,
    layers,
    brushPreset,
    brushRadius,
    settings,
    getBrushCellsAt,
    tileIndex,
    elements,
    map.id,
    map.width,
    map.height,
    onUpdateElements,
    onCreateElements,
    onDeleteElements,
  ]);

  const paintAtPos = useCallback((worldPos: { x: number; y: number }) => {
    paintStroke([worldPos]);
  }, [paintStroke]);

  // Stage Mouse Down
  const handleMouseDown = useCallback((e: Konva.KonvaEventObject<MouseEvent>) => {
    // Middle click or Space+Left click -> Pan
    if (e.evt.button === 1 || (e.evt.button === 0 && (isSpacePressed || tool === 'hand'))) {
      setIsPanning(true);
      setPanStart({ x: e.evt.clientX - viewport.x, y: e.evt.clientY - viewport.y });
      return;
    }

    if (e.evt.button !== 0) return;
    const stage = stageRef.current;
    if (!stage) return;
    const pointer = stage.getPointerPosition();
    if (!pointer) return;
    const worldPos = screenToWorld(pointer, viewport);

    // 1. SELECT TOOL: Click on empty space -> start marquee or deselect
    if (tool === 'select') {
      const clickedOnEmpty = e.target === stage || e.target.name() === 'background-rect';
      if (clickedOnEmpty) {
        if (!e.evt.shiftKey) {
          onSelectElements([]);
        }
        setSelectionBox({
          x1: worldPos.x,
          y1: worldPos.y,
          x2: worldPos.x,
          y2: worldPos.y,
        });
      }
      return;
    }

    // 2. BRUSH & ERASER TOOLS: Start painting
    if (tool === 'brush' || tool === 'eraser') {
      setIsBrushing(true);
      lastBrushPosRef.current = worldPos;
      paintStroke([worldPos]);
      return;
    }

    // 3. TILE TOOL: Click to place tile
    if (tool === 'tile') {
      let targetX = worldPos.x;
      let targetY = worldPos.y;
      let gridCoords: { q?: number; r?: number; row?: number; column?: number } = {};

      let isOctagonGap = false;

      if (settings.grid.enabled && settings.snap.grid) {
        if (settings.grid.type === 'hex-flat' || settings.grid.type === 'hex-pointy') {
          const snapped = snapToHexGrid(worldPos.x, worldPos.y, settings.grid.size, settings.grid.type, settings.grid.offsetX, settings.grid.offsetY);
          targetX = snapped.point.x;
          targetY = snapped.point.y;
          gridCoords = { q: snapped.q, r: snapped.r, column: snapped.q, row: snapped.r };
        } else if (settings.grid.type === 'octagon') {
          const snapped = snapToOctagonGrid(worldPos.x, worldPos.y, settings.grid.size, settings.grid.gap, settings.grid.offsetX, settings.grid.offsetY);
          targetX = snapped.point.x;
          targetY = snapped.point.y;
          gridCoords = { row: snapped.row, column: snapped.col, q: snapped.col, r: snapped.row };
          isOctagonGap = snapped.kind === 'square_gap';
        } else {
          const snapped = snapToSquareGrid(worldPos.x, worldPos.y, settings.grid.size, settings.grid.gap, settings.grid.offsetX, settings.grid.offsetY);
          targetX = snapped.x;
          targetY = snapped.y;
          const step = settings.grid.size + settings.grid.gap;
          const col = Math.round((targetX - settings.grid.offsetX - settings.grid.size / 2) / step);
          const row = Math.round((targetY - settings.grid.offsetY - settings.grid.size / 2) / step);
          gridCoords = { row, column: col };
        }
      }

      const isPointy = settings.grid.enabled && settings.grid.type === 'hex-pointy';
      const isFlat = settings.grid.enabled && settings.grid.type === 'hex-flat';
      const isSquare = settings.grid.enabled && settings.grid.type === 'square';
      const isOctagon = settings.grid.enabled && settings.grid.type === 'octagon';

      let shape: TileData['shape'] = 'hexagon';
      let w = (settings.grid.size || 40) * 2;
      let h = Math.sqrt(3) * (settings.grid.size || 40);

      if (isOctagon) {
        const octSize = (settings.grid.size || 40) * 2 * Math.cos(Math.PI / 8);
        w = octSize;
        h = octSize;
        if (isOctagonGap) {
          shape = 'square';
        } else {
          shape = 'octagon';
        }
      } else if (isSquare) {
        shape = 'square';
        w = settings.grid.size || 40;
        h = settings.grid.size || 40;
      } else if (isPointy) {
        shape = 'hexagon';
        w = Math.sqrt(3) * (settings.grid.size || 40);
        h = (settings.grid.size || 40) * 2;
      } else if (isFlat) {
        shape = 'hexagon';
        w = (settings.grid.size || 40) * 2;
        h = Math.sqrt(3) * (settings.grid.size || 40);
      } else {
        shape = brushPreset.shape || 'hexagon';
        w = (settings.grid.size || 40) * 2;
        h = (settings.grid.size || 40) * 2;
      }

      const newTile: MapElement = {
        id: `tile-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        mapId: map.id,
        layerId: activeLayerId || layers[0]?.id || 'default',
        type: 'tile',
        transform: {
          x: targetX,
          y: targetY,
          width: w,
          height: h,
          rotation: 0,
        },
        style: {
          fillColor: brushPreset.fill.type === 'color' ? brushPreset.fill.color : '#386641',
          fillOpacity: 1,
          strokeColor: brushPreset.strokeColor || '#284d30',
          strokeWidth: brushPreset.strokeWidth ?? 1,
          strokeStyle: 'solid',
        },
        data: {
          shape,
          isOctagonGap: isOctagonGap ? true : undefined,
          hexType: isPointy ? 'hex-pointy' : 'hex-flat',
          grid: gridCoords,
          fill: brushPreset.fill,
        },
        categoryId: brushPreset.category,
        visible: true,
        locked: false,
        zIndex: 1,
      };
      onCreateElements([newTile]);
      return;
    }

    // 4. REGION TOOL: Click directly to claim/toggle map tiles for faction territory
    if (tool === 'region') {
      // Find which tile was clicked
      // Check 1: did click hit an existing tile element on the map?
      const clickedTileEl = elements.find((el) => {
        if (el.type !== 'tile') return false;
        const halfW = (el.transform.width ?? 50) / 2;
        const halfH = (el.transform.height ?? 50) / 2;
        return (
          Math.abs(worldPos.x - el.transform.x) <= halfW * 1.15 &&
          Math.abs(worldPos.y - el.transform.y) <= halfH * 1.15
        );
      });

      let targetTile: RegionTile;
      if (clickedTileEl) {
        const td = clickedTileEl.data as unknown as TileData;
        targetTile = {
          id: clickedTileEl.id,
          x: clickedTileEl.transform.x,
          y: clickedTileEl.transform.y,
          worldX: clickedTileEl.transform.x,
          worldY: clickedTileEl.transform.y,
          shape: (td?.shape as string) || 'hexagon',
          width: clickedTileEl.transform.width ?? 60,
          height: clickedTileEl.transform.height ?? 60,
          hexType: (clickedTileEl.data.hexType as string) || (settings.grid.type === 'hex-pointy' ? 'hex-pointy' : 'hex-flat'),
          q: td?.grid?.q,
          r: td?.grid?.r,
        };
      } else {
        // Check 2: snap to current grid
        let targetX = worldPos.x;
        let targetY = worldPos.y;
        let gridCoords: { q?: number; r?: number } = {};
        const isPointy = settings.grid.type === 'hex-pointy';
        const isSquare = settings.grid.type === 'square';
        const isOctagon = settings.grid.type === 'octagon';

        if (settings.grid.type === 'hex-flat' || settings.grid.type === 'hex-pointy') {
          const snapped = snapToHexGrid(worldPos.x, worldPos.y, settings.grid.size, settings.grid.type, settings.grid.offsetX, settings.grid.offsetY);
          targetX = snapped.point.x;
          targetY = snapped.point.y;
          gridCoords = { q: snapped.q, r: snapped.r };
        } else if (settings.grid.type === 'octagon') {
          const snapped = snapToOctagonGrid(worldPos.x, worldPos.y, settings.grid.size, settings.grid.gap, settings.grid.offsetX, settings.grid.offsetY);
          targetX = snapped.point.x;
          targetY = snapped.point.y;
          gridCoords = { q: snapped.col, r: snapped.row };
        } else {
          const snapped = snapToSquareGrid(worldPos.x, worldPos.y, settings.grid.size, settings.grid.gap, settings.grid.offsetX, settings.grid.offsetY);
          targetX = snapped.x;
          targetY = snapped.y;
          const step = settings.grid.size + settings.grid.gap;
          const col = Math.round((targetX - settings.grid.offsetX - settings.grid.size / 2) / step);
          const row = Math.round((targetY - settings.grid.offsetY - settings.grid.size / 2) / step);
          gridCoords = { q: col, r: row };
        }

        const shape = isSquare ? 'square' : isOctagon ? 'octagon' : 'hexagon';
        const w = isPointy
          ? Math.sqrt(3) * (settings.grid.size || 40)
          : (settings.grid.size || 40) * 2;
        const h = isPointy
          ? (settings.grid.size || 40) * 2
          : Math.sqrt(3) * (settings.grid.size || 40);

        targetTile = {
          x: targetX,
          y: targetY,
          worldX: targetX,
          worldY: targetY,
          shape,
          width: w,
          height: h,
          hexType: isPointy ? 'hex-pointy' : 'hex-flat',
          q: gridCoords.q,
          r: gridCoords.r,
        };
      }

      // Find active region
      let activeRegion = elements.find(
        (el) => el.type === 'region' && selectedIds.includes(el.id)
      );

      if (!activeRegion) {
        const allRegions = elements.filter((el) => el.type === 'region');
        if (allRegions.length === 1 && allRegions[0]) {
          activeRegion = allRegions[0];
          onSelectElements([allRegions[0].id]);
        }
      }

      if (activeRegion) {
        const rData = activeRegion.data as unknown as RegionData;
        const currentTiles: RegionTile[] = Array.isArray(rData?.tiles) ? [...rData.tiles] : [];

        // Check if clicked tile is already claimed in this territory
        const matchIndex = currentTiles.findIndex((t) => {
          if (targetTile.id && t.id && targetTile.id === t.id) return true;
          if (targetTile.q !== undefined && targetTile.r !== undefined && t.q !== undefined && t.r !== undefined) {
            return targetTile.q === t.q && targetTile.r === t.r;
          }
          const tWX = t.worldX !== undefined ? t.worldX : t.x;
          const tWY = t.worldY !== undefined ? t.worldY : t.y;
          return Math.hypot(tWX - targetTile.x, tWY - targetTile.y) < Math.min(targetTile.width || 50, targetTile.height || 50) * 0.45;
        });

        let nextTiles: RegionTile[];
        if (matchIndex >= 0) {
          // Toggle off: remove tile
          nextTiles = currentTiles.filter((_, idx) => idx !== matchIndex);
        } else {
          // Toggle on: add tile
          nextTiles = [...currentTiles, targetTile];
        }

        let minX = activeRegion.transform.x;
        let minY = activeRegion.transform.y;
        let w = activeRegion.transform.width;
        let h = activeRegion.transform.height;

        if (nextTiles.length > 0) {
          const xs = nextTiles.map((t) => (t.worldX !== undefined ? t.worldX : t.x));
          const ys = nextTiles.map((t) => (t.worldY !== undefined ? t.worldY : t.y));
          minX = Math.min(...xs);
          minY = Math.min(...ys);
          const maxX = Math.max(...xs);
          const maxY = Math.max(...ys);
          w = Math.max(50, maxX - minX + (targetTile.width || 60));
          h = Math.max(50, maxY - minY + (targetTile.height || 60));
        }

        onUpdateElements([
          {
            ...activeRegion,
            transform: {
              ...activeRegion.transform,
              x: minX,
              y: minY,
              width: w,
              height: h,
            },
            data: {
              ...activeRegion.data,
              tiles: nextTiles,
            },
          },
        ]);
      } else {
        // Create brand new region with this tile
        const newRegion: MapElement = {
          id: `region-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          mapId: map.id,
          layerId: activeLayerId || layers[0]?.id || 'default',
          type: 'region',
          transform: {
            x: targetTile.x,
            y: targetTile.y,
            width: targetTile.width || 60,
            height: targetTile.height || 60,
            rotation: 0,
          },
          style: {
            fillColor: '#3b82f6',
            fillOpacity: 0.35,
            strokeColor: '#1d4ed8',
            strokeWidth: 2,
            strokeStyle: 'solid',
            halo: {
              enabled: true,
              color: '#3b82f6',
              width: 14,
              blur: 8,
              opacity: 0.45,
              mode: 'outer',
            },
          },
          data: {
            name: '势力范围',
            category: 'faction',
            points: [],
            tiles: [targetTile],
            closed: true,
          },
          visible: true,
          locked: false,
          zIndex: 6,
        };
        onCreateElements([newRegion]);
        onSelectElements([newRegion.id]);
      }
      return;
    }

    // 4b. PATH TOOL: Add vertex
    if (tool === 'path') {
      setDrawingPoints(prev => [...prev, worldPos]);
      return;
    }

    // 5. TEXT TOOL: Click to place text
    if (tool === 'text') {
      const newText: MapElement = {
        id: `text-${Date.now().toString(36)}`,
        mapId: map.id,
        layerId: activeLayerId || layers[0]?.id || 'default',
        type: 'text',
        transform: { x: worldPos.x, y: worldPos.y, width: 120, height: 30, rotation: 0 },
        style: { fillColor: '#ffffff', fontSize: 16, fontFamily: 'sans-serif' },
        data: { text: '新文本' },
        visible: true,
        locked: false,
        zIndex: 20,
      };
      onCreateElements([newText]);
      onSelectElements([newText.id]);
      return;
    }

    // 6. SHAPE TOOL: Click to place shape
    if (tool === 'shape') {
      const newShape: MapElement = {
        id: `shape-${Date.now().toString(36)}`,
        mapId: map.id,
        layerId: activeLayerId || layers[0]?.id || 'default',
        type: 'shape',
        transform: { x: worldPos.x, y: worldPos.y, width: 80, height: 80, rotation: 0 },
        style: { fillColor: '#4299e1', strokeColor: '#2b6cb0', strokeWidth: 2 },
        data: { shapeType: 'rect' },
        visible: true,
        locked: false,
        zIndex: 10,
      };
      onCreateElements([newShape]);
      onSelectElements([newShape.id]);
      return;
    }

    // 7. MARKER TOOL: Click to place marker (支持 Stamp 戳印与网格吸附)
    if (tool === 'marker') {
      let targetX = worldPos.x;
      let targetY = worldPos.y;

      if (settings.grid.enabled && settings.snap.grid) {
        if (settings.grid.type === 'hex-flat' || settings.grid.type === 'hex-pointy') {
          const snapped = snapToHexGrid(worldPos.x, worldPos.y, settings.grid.size, settings.grid.type, settings.grid.offsetX, settings.grid.offsetY);
          targetX = snapped.point.x;
          targetY = snapped.point.y;
        } else if (settings.grid.type === 'octagon') {
          const snapped = snapToOctagonGrid(worldPos.x, worldPos.y, settings.grid.size, settings.grid.gap, settings.grid.offsetX, settings.grid.offsetY);
          targetX = snapped.point.x;
          targetY = snapped.point.y;
        } else {
          const snapped = snapToSquareGrid(worldPos.x, worldPos.y, settings.grid.size, settings.grid.gap, settings.grid.offsetX, settings.grid.offsetY);
          targetX = snapped.x;
          targetY = snapped.y;
        }
      }

      const icon = activeStamp?.icon || '📍';
      const label = activeStamp?.label || '新地标';

      const newMarker: MapElement = {
        id: `marker-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        mapId: map.id,
        layerId: activeLayerId || layers[0]?.id || 'default',
        type: 'marker',
        transform: { x: targetX, y: targetY, width: 36, height: 36, rotation: 0 },
        style: { fillColor: '#e53e3e' },
        data: { icon, label },
        visible: true,
        locked: false,
        zIndex: 15,
      };
      onCreateElements([newMarker]);
      // 保持处于 marker 图章戳放模式，不强制打断连续戳印
      return;
    }
  }, [
    isSpacePressed,
    tool,
    viewport,
    settings,
    brushPreset,
    activeLayerId,
    activeStamp,
    layers,
    map.id,
    paintStroke,
    onSelectElements,
    onCreateElements,
  ]);

  // Stage Mouse Move
  const handleMouseMove = useCallback((e: Konva.KonvaEventObject<MouseEvent>) => {
    if (isPanning) {
      onViewportChange({
        ...viewport,
        x: e.evt.clientX - panStart.x,
        y: e.evt.clientY - panStart.y,
      });
      return;
    }

    const stage = stageRef.current;
    if (!stage) return;
    const pointer = stage.getPointerPosition();
    if (!pointer) return;
    const worldPos = screenToWorld(pointer, viewport);
    setCursorWorldPos(worldPos);

    // Update cursor coordinates info
    let gridCoords: { q?: number; r?: number } | undefined;
    if (settings.grid.enabled) {
      if (settings.grid.type === 'hex-flat' || settings.grid.type === 'hex-pointy') {
        const hex = snapToHexGrid(worldPos.x, worldPos.y, settings.grid.size, settings.grid.type, settings.grid.offsetX, settings.grid.offsetY);
        gridCoords = { q: hex.q, r: hex.r };
      } else if (settings.grid.type === 'octagon') {
        const oct = snapToOctagonGrid(worldPos.x, worldPos.y, settings.grid.size, settings.grid.gap, settings.grid.offsetX, settings.grid.offsetY);
        gridCoords = { q: oct.col, r: oct.row };
      }
    }
    onCursorMove?.(worldPos, gridCoords);

    // Update brush, eraser & tile hover
    if (tool === 'brush' || tool === 'eraser' || tool === 'tile') {
      setBrushHoverPos(worldPos);
      if ((tool === 'brush' || tool === 'eraser') && isBrushing) {
        if (lastBrushPosRef.current) {
          const dist = Math.hypot(worldPos.x - lastBrushPosRef.current.x, worldPos.y - lastBrushPosRef.current.y);
          const stepSize = Math.max(10, (settings.grid.size || 40) * 0.35);
          const strokePoints: Array<{ x: number; y: number }> = [];
          if (dist > stepSize) {
            const steps = Math.min(30, Math.ceil(dist / stepSize));
            for (let i = 1; i <= steps; i++) {
              const t = i / steps;
              strokePoints.push({
                x: lastBrushPosRef.current.x + (worldPos.x - lastBrushPosRef.current.x) * t,
                y: lastBrushPosRef.current.y + (worldPos.y - lastBrushPosRef.current.y) * t,
              });
            }
          } else {
            strokePoints.push(worldPos);
          }
          paintStroke(strokePoints);
        } else {
          paintStroke([worldPos]);
        }
        lastBrushPosRef.current = worldPos;
      }
    }

    // Update selection box
    if (selectionBox) {
      setSelectionBox({
        ...selectionBox,
        x2: worldPos.x,
        y2: worldPos.y,
      });
    }
  }, [
    isPanning,
    panStart,
    viewport,
    onViewportChange,
    settings,
    onCursorMove,
    tool,
    isBrushing,
    paintStroke,
    selectionBox,
  ]);

  // Stage Mouse Up
  const handleMouseUp = useCallback(() => {
    if (isPanning) {
      setIsPanning(false);
    }
    if (isBrushing) {
      setIsBrushing(false);
      lastBrushPosRef.current = null;
    }

    // Finalize selection box
    if (selectionBox) {
      const left = Math.min(selectionBox.x1, selectionBox.x2);
      const right = Math.max(selectionBox.x1, selectionBox.x2);
      const top = Math.min(selectionBox.y1, selectionBox.y2);
      const bottom = Math.max(selectionBox.y1, selectionBox.y2);

      const boxRect = { x: left, y: top, width: right - left, height: bottom - top };

      // If user dragged more than 5px, select enclosed/intersecting elements
      if (boxRect.width > 5 || boxRect.height > 5) {
        const matchingIds = visibleElements
          .filter(el => {
            const { x, y, width = 60, height = 60 } = el.transform;
            return rectIntersectsRect(boxRect, { x: x - width / 2, y: y - height / 2, width, height });
          })
          .map(el => el.id);

        onSelectElements(matchingIds);
      }
      setSelectionBox(null);
    }
  }, [isPanning, isBrushing, selectionBox, visibleElements, onSelectElements]);

  // Finish polyline path on double-click
  const handleDoubleClick = useCallback(() => {
    if (tool === 'path' && drawingPoints.length >= 2) {
      const minX = Math.min(...drawingPoints.map(p => p.x));
      const minY = Math.min(...drawingPoints.map(p => p.y));
      const maxX = Math.max(...drawingPoints.map(p => p.x));
      const maxY = Math.max(...drawingPoints.map(p => p.y));

      const newPath: MapElement = {
        id: `path-${Date.now().toString(36)}`,
        mapId: map.id,
        layerId: activeLayerId || layers[0]?.id || 'default',
        type: 'path',
        transform: {
          x: minX,
          y: minY,
          width: maxX - minX,
          height: maxY - minY,
          rotation: 0,
        },
        style: {
          strokeColor: '#e53e3e',
          strokeWidth: 3,
          strokeStyle: 'solid',
          curve: true,
        },
        data: {
          points: drawingPoints,
        },
        visible: true,
        locked: false,
        zIndex: 8,
      };
      onCreateElements([newPath]);
      onSelectElements([newPath.id]);
      setDrawingPoints([]);
    }
  }, [tool, drawingPoints, map.id, activeLayerId, layers, onCreateElements, onSelectElements]);

  // Element Selection Handler
  const handleElementSelect = useCallback((e: Konva.KonvaEventObject<MouseEvent>, el: MapElement) => {
    if (tool === 'eraser') {
      e.cancelBubble = true;
      if (el.type === 'tile') {
        const eraseBgColor = settings.backgroundColor || '#18191c';
        onUpdateElements([{
          ...el,
          style: { ...el.style, fillColor: eraseBgColor, strokeColor: eraseBgColor, strokeWidth: 0 },
          data: { ...el.data, fill: { type: 'color', color: eraseBgColor } },
          categoryId: undefined,
        }]);
      } else {
        onDeleteElements?.([el.id]);
      }
      return;
    }
    if (tool !== 'select') return;
    e.cancelBubble = true;

    if (e.evt.shiftKey) {
      if (selectedIds.includes(el.id)) {
        onSelectElements(selectedIds.filter(id => id !== el.id));
      } else {
        onSelectElements([...selectedIds, el.id]);
      }
    } else {
      if (!selectedIds.includes(el.id)) {
        onSelectElements([el.id]);
      }
    }
  }, [tool, selectedIds, settings.backgroundColor, onSelectElements, onUpdateElements, onDeleteElements]);

  // Element Drag End with Snapping
  const handleElementDragEnd = useCallback((e: Konva.KonvaEventObject<DragEvent>, el: MapElement) => {
    const rawX = e.target.x();
    const rawY = e.target.y();

    const snap = computeSnap(
      { x: rawX, y: rawY, width: el.transform.width ?? 60, height: el.transform.height ?? 60 },
      elements,
      settings,
      el.id
    );

    e.target.x(snap.x);
    e.target.y(snap.y);
    setSnapGuides(snap.guides);

    setTimeout(() => setSnapGuides([]), 400);

    onUpdateElements([{
      ...el,
      transform: {
        ...el.transform,
        x: snap.x,
        y: snap.y,
      },
    }]);
  }, [elements, settings, onUpdateElements]);

  // Transformer End Handler
  const handleTransformEnd = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const updated: MapElement[] = [];
    selectedIds.forEach(id => {
      const node = stage.findOne(`#${id}`);
      const el = elements.find(item => item.id === id);
      if (node && el) {
        const scaleX = node.scaleX();
        const scaleY = node.scaleY();
        node.scaleX(1);
        node.scaleY(1);

        const rawPoints = (el.data?.points as Array<{ x: number; y: number }>) || [];
        if ((el.type === 'region' || el.type === 'path') && rawPoints.length > 0) {
          const oldOriginX = el.transform.x;
          const oldOriginY = el.transform.y;
          const newOriginX = Math.round(node.x());
          const newOriginY = Math.round(node.y());
          const newPoints = rawPoints.map(p => ({
            x: Math.round(newOriginX + (p.x - oldOriginX) * scaleX),
            y: Math.round(newOriginY + (p.y - oldOriginY) * scaleY),
          }));
          const minX = Math.min(...newPoints.map(p => p.x));
          const minY = Math.min(...newPoints.map(p => p.y));
          const maxX = Math.max(...newPoints.map(p => p.x));
          const maxY = Math.max(...newPoints.map(p => p.y));
          node.x(minX);
          node.y(minY);
          updated.push({
            ...el,
            transform: {
              ...el.transform,
              x: minX,
              y: minY,
              width: Math.max(10, maxX - minX),
              height: Math.max(10, maxY - minY),
              rotation: Math.round(node.rotation()),
            },
            data: {
              ...el.data,
              points: newPoints,
            },
          });
        } else {
          updated.push({
            ...el,
            transform: {
              ...el.transform,
              x: Math.round(node.x()),
              y: Math.round(node.y()),
              width: Math.max(10, Math.round((el.transform.width ?? 60) * scaleX)),
              height: Math.max(10, Math.round((el.transform.height ?? 60) * scaleY)),
              rotation: Math.round(node.rotation()),
            },
          });
        }
      }
    });

    if (updated.length > 0) {
      onUpdateElements(updated);
    }
  }, [selectedIds, elements, onUpdateElements]);

  // Handle HTML5 Drag and Drop into Canvas
  const handleContainerDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOverPos(null);

    let rawData =
      e.dataTransfer.getData('application/worldara-dnd') ||
      e.dataTransfer.getData('application/json') ||
      e.dataTransfer.getData('text/plain');

    if (!rawData && typeof window !== 'undefined' && (window as unknown as { __WORLDARA_CURRENT_DRAG__?: unknown }).__WORLDARA_CURRENT_DRAG__) {
      rawData = JSON.stringify((window as unknown as { __WORLDARA_CURRENT_DRAG__?: unknown }).__WORLDARA_CURRENT_DRAG__);
    }
    if (!rawData) return;

    try {
      const payload = JSON.parse(rawData);
      const containerRect = containerRef.current?.getBoundingClientRect();
      if (!containerRect) return;

      const clientX = e.clientX - containerRect.left;
      const clientY = e.clientY - containerRect.top;
      const worldPos = screenToWorld({ x: clientX, y: clientY }, viewport);

      let targetX = worldPos.x;
      let targetY = worldPos.y;
      let gridCoords: { q?: number; r?: number; row?: number; column?: number } = {};
      let isOctagonGapDrop = false;

      if (settings.grid.enabled && settings.snap.grid) {
        if (settings.grid.type === 'hex-flat' || settings.grid.type === 'hex-pointy') {
          const snapped = snapToHexGrid(worldPos.x, worldPos.y, settings.grid.size, settings.grid.type, settings.grid.offsetX, settings.grid.offsetY);
          targetX = snapped.point.x;
          targetY = snapped.point.y;
          gridCoords = { q: snapped.q, r: snapped.r, column: snapped.q, row: snapped.r };
        } else if (settings.grid.type === 'octagon') {
          const snapped = snapToOctagonGrid(worldPos.x, worldPos.y, settings.grid.size, settings.grid.gap, settings.grid.offsetX, settings.grid.offsetY);
          targetX = snapped.point.x;
          targetY = snapped.point.y;
          gridCoords = { row: snapped.row, column: snapped.col, q: snapped.col, r: snapped.row };
          isOctagonGapDrop = snapped.kind === 'square_gap';
        } else {
          const snapped = snapToSquareGrid(worldPos.x, worldPos.y, settings.grid.size, settings.grid.gap, settings.grid.offsetX, settings.grid.offsetY);
          targetX = snapped.x;
          targetY = snapped.y;
          const step = settings.grid.size + settings.grid.gap;
          const col = Math.round((targetX - settings.grid.offsetX - settings.grid.size / 2) / step);
          const row = Math.round((targetY - settings.grid.offsetY - settings.grid.size / 2) / step);
          gridCoords = { row, column: col };
        }
      }

      const layerId = activeLayerId || layers[0]?.id || 'default';

      if (payload.type === 'marker') {
        const newMarker: MapElement = {
          id: `marker-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          mapId: map.id,
          layerId,
          type: 'marker',
          transform: { x: targetX, y: targetY, width: 36, height: 36, rotation: 0 },
          style: { fillColor: '#e53e3e' },
          data: { icon: payload.icon || '📍', label: payload.label || '新地标' },
          visible: true,
          locked: false,
          zIndex: 15,
        };
        onCreateElements([newMarker]);
        onSelectElements([newMarker.id]);
      } else if (payload.type === 'tile-preset' || payload.type === 'tile-color') {
        const preset = payload.preset as TilePreset | undefined;
        const color = payload.type === 'tile-color'
          ? (payload.color as string)
          : preset?.fill && preset.fill.type === 'color'
          ? preset.fill.color
          : '#386641';
        const strokeColor = payload.type === 'tile-preset' && preset?.strokeColor
          ? preset.strokeColor
          : '#284d30';
        const strokeWidth = payload.type === 'tile-preset' && preset?.strokeWidth !== undefined
          ? preset.strokeWidth
          : 1;
        const category = payload.type === 'tile-preset'
          ? preset?.category
          : brushPreset.category;

        // Check if an existing tile is at target location
        const distThreshold = (settings.grid.size || 40) * 0.75;
        const existingTile = elements.find(
          (el) => el.type === 'tile' && Math.hypot(el.transform.x - targetX, el.transform.y - targetY) < distThreshold
        );

        if (existingTile) {
          onUpdateElements([
            {
              ...existingTile,
              style: {
                ...existingTile.style,
                fillColor: color,
                strokeColor,
                strokeWidth,
              },
              data: {
                ...existingTile.data,
                fill: { type: 'color', color },
              },
              categoryId: category || existingTile.categoryId,
            },
          ]);
          onSelectElements([existingTile.id]);
        } else {
          const isPointy = settings.grid.enabled && settings.grid.type === 'hex-pointy';
          const isFlat = settings.grid.enabled && settings.grid.type === 'hex-flat';
          const isSquare = settings.grid.enabled && settings.grid.type === 'square';
          const isOctagon = settings.grid.enabled && settings.grid.type === 'octagon';

          let shape: TileData['shape'] = 'hexagon';
          let w = (settings.grid.size || 40) * 2;
          let h = Math.sqrt(3) * (settings.grid.size || 40);

          if (isOctagon) {
            const octSize = (settings.grid.size || 40) * 2 * Math.cos(Math.PI / 8);
            w = octSize;
            h = octSize;
            if (isOctagonGapDrop) {
              shape = 'square';
            } else {
              shape = 'octagon';
            }
          } else if (isSquare) {
            shape = 'square';
            w = settings.grid.size || 40;
            h = settings.grid.size || 40;
          } else if (isPointy) {
            shape = 'hexagon';
            w = Math.sqrt(3) * (settings.grid.size || 40);
            h = (settings.grid.size || 40) * 2;
          } else if (isFlat) {
            shape = 'hexagon';
            w = (settings.grid.size || 40) * 2;
            h = Math.sqrt(3) * (settings.grid.size || 40);
          } else {
            shape = preset?.shape || 'hexagon';
            w = (settings.grid.size || 40) * 2;
            h = (settings.grid.size || 40) * 2;
          }

          const newTile: MapElement = {
            id: `tile-drop-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
            mapId: map.id,
            layerId,
            type: 'tile',
            transform: {
              x: targetX,
              y: targetY,
              width: w,
              height: h,
              rotation: 0,
            },
            style: {
              fillColor: color,
              fillOpacity: 1,
              strokeColor,
              strokeWidth,
              strokeStyle: 'solid',
            },
            data: {
              shape,
              isOctagonGap: isOctagonGapDrop ? true : undefined,
              hexType: isPointy ? 'hex-pointy' : 'hex-flat',
              grid: gridCoords,
              fill: { type: 'color', color },
            },
            categoryId: category,
            visible: true,
            locked: false,
            zIndex: 1,
          };
          onCreateElements([newTile]);
          onSelectElements([newTile.id]);
        }
      } else if (payload.type === 'entity') {
        const newMarker: MapElement = {
          id: `marker-entity-${payload.id}-${Date.now().toString(36)}`,
          mapId: map.id,
          layerId,
          type: 'marker',
          entityId: payload.id,
          transform: { x: targetX, y: targetY, width: 36, height: 36, rotation: 0 },
          style: { fillColor: '#8b5cf6' },
          data: { icon: '🏷️', label: payload.name || '实体标记' },
          visible: true,
          locked: false,
          zIndex: 15,
        };
        onCreateElements([newMarker]);
        onSelectElements([newMarker.id]);
      }
    } catch (err) {
      console.error('Failed to parse dropped element:', err);
    }
  }, [
    viewport,
    settings,
    map.id,
    activeLayerId,
    layers,
    brushPreset,
    elements,
    onCreateElements,
    onUpdateElements,
    onSelectElements,
  ]);

  const cursorClass = isSpacePressed || tool === 'hand'
    ? isPanning ? 'cursor-grabbing' : 'cursor-grab'
    : tool === 'brush' || tool === 'eraser'
    ? 'cursor-cell'
    : tool === 'select'
    ? 'cursor-default'
    : 'cursor-crosshair';

  return (
    <div
      ref={containerRef}
      onDragEnter={(e) => {
        e.preventDefault();
        e.stopPropagation();
        e.dataTransfer.dropEffect = 'copy';
      }}
      onDragOver={(e) => {
        e.preventDefault();
        e.stopPropagation();
        e.dataTransfer.dropEffect = 'copy';

        const containerRect = containerRef.current?.getBoundingClientRect();
        if (!containerRect) return;

        const clientX = e.clientX - containerRect.left;
        const clientY = e.clientY - containerRect.top;
        const worldPos = screenToWorld({ x: clientX, y: clientY }, viewport);

        let snapPos: { x: number; y: number; kind?: 'octagon' | 'square_gap' } = worldPos;
        if (settings.grid.enabled && settings.snap.grid) {
          if (settings.grid.type === 'hex-flat' || settings.grid.type === 'hex-pointy') {
            snapPos = snapToHexGrid(worldPos.x, worldPos.y, settings.grid.size, settings.grid.type, settings.grid.offsetX, settings.grid.offsetY).point;
          } else if (settings.grid.type === 'octagon') {
            const octSnap = snapToOctagonGrid(worldPos.x, worldPos.y, settings.grid.size, settings.grid.gap, settings.grid.offsetX, settings.grid.offsetY);
            snapPos = { x: octSnap.point.x, y: octSnap.point.y, kind: octSnap.kind };
          } else {
            const sq = snapToSquareGrid(worldPos.x, worldPos.y, settings.grid.size, settings.grid.gap, settings.grid.offsetX, settings.grid.offsetY);
            snapPos = { x: sq.x, y: sq.y };
          }
        }
        setDragOverPos(snapPos);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) {
          setDragOverPos(null);
        }
      }}
      onDrop={handleContainerDrop}
      className={cursorClass}
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
        overflow: 'hidden',
        userSelect: 'none',
        background: '#181526',
      }}
    >
      <Stage
        ref={stageRef}
        width={containerSize.width}
        height={containerSize.height}
        x={viewport.x}
        y={viewport.y}
        scaleX={viewport.zoom}
        scaleY={viewport.zoom}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onDblClick={handleDoubleClick}
      >
        {/* Layer 0: Background (全向无限底板 + 核心初始区参考框) */}
        <Layer id="layer-background">
          <Rect
            name="background-rect"
            x={-100000}
            y={-100000}
            width={200000}
            height={200000}
            fill={settings.backgroundColor || '#181526'}
            opacity={settings.backgroundOpacity ?? 1}
          />
          {/* 核心初始区域参考框（优雅虚线标界，四周可无限延伸放置） */}
          <Group name="core-map-boundary" listening={false}>
            <Rect
              x={0}
              y={0}
              width={map.width}
              height={map.height}
              stroke="#4a5568"
              strokeWidth={1.5}
              dash={[8, 6]}
              opacity={0.65}
              fill="transparent"
            />
            <Rect
              x={6}
              y={6}
              width={140}
              height={22}
              fill="rgba(15, 23, 42, 0.75)"
              cornerRadius={4}
            />
            <Text
              x={12}
              y={11}
              text={`核心区域: ${map.width} × ${map.height}`}
              fontSize={11}
              fill="#94a3b8"
              fontFamily="sans-serif"
            />
          </Group>
        </Layer>

        {/* Layer 1: Grid (解除硬性裁切，无限平铺延伸) */}
        <Layer id="layer-grid">
          <GridRenderer
            settings={settings}
            visibleBounds={visibleBounds}
            mapWidth={map.width}
            mapHeight={map.height}
          />
        </Layer>

        {/* Layer 2: Map Elements (在放置/绘图工具下透传事件至Stage，在select/eraser工具下响应交互) */}
        <Layer id="layer-elements" listening={tool === 'select' || tool === 'eraser'}>
          {visibleElements.map(el => (
            <ElementRenderer
              key={el.id}
              element={el}
              isSelected={selectedIds.includes(el.id)}
              isEditingVertices={isEditingVertices}
              onSelect={handleElementSelect}
              onDragEnd={handleElementDragEnd}
              onVertexDragEnd={onVertexDragEnd}
              onAddVertex={onAddVertex}
              onDeleteVertex={onDeleteVertex}
              onOpenEntityDetail={onOpenEntityDetail}
              isDraggable={tool === 'select'}
            />
          ))}

          {/* Active Transformer for Selected Elements (hidden in vertex edit mode) */}
          {tool === 'select' && !isEditingVertices && (
            <SelectionTransformer
              selectedIds={selectedIds}
              stageRef={stageRef}
              onTransformEnd={handleTransformEnd}
            />
          )}
        </Layer>

        {/* Layer 3: Interaction Overlays (Marquee box, snap lines, drawing draft, brush radius, stamp ghost) */}
        <Layer id="layer-overlay" listening={false}>
          {/* Marquee Selection Box */}
          {selectionBox && (
            <Rect
              x={Math.min(selectionBox.x1, selectionBox.x2)}
              y={Math.min(selectionBox.y1, selectionBox.y2)}
              width={Math.abs(selectionBox.x2 - selectionBox.x1)}
              height={Math.abs(selectionBox.y2 - selectionBox.y1)}
              fill="rgba(59, 130, 246, 0.15)"
              stroke="#3b82f6"
              strokeWidth={1}
              dash={[4, 4]}
            />
          )}

          {/* Snap Guidelines */}
          {snapGuides.map((guide, idx) => (
            <Line
              key={idx}
              points={
                guide.orientation === 'vertical'
                  ? [guide.position, guide.start, guide.position, guide.end]
                  : [guide.start, guide.position, guide.end, guide.position]
              }
              stroke="#00ffff"
              strokeWidth={1}
              dash={[3, 3]}
            />
          ))}

          {/* Region / Path Drafting Vertices */}
          {drawingPoints.length > 0 && (
            <>
              <Line
                points={drawingPoints.flatMap(p => [p.x, p.y])}
                stroke="#38a169"
                strokeWidth={2}
                dash={[4, 4]}
              />
              {drawingPoints.map((p, idx) => (
                <Circle
                  key={idx}
                  x={p.x}
                  y={p.y}
                  radius={4}
                  fill="#38a169"
                  stroke="#ffffff"
                  strokeWidth={1.5}
                />
              ))}
            </>
          )}

          {/* Marker / Stamp Hover Placement Ghost Preview */}
          {tool === 'marker' && cursorWorldPos && (() => {
            let snapX = cursorWorldPos.x;
            let snapY = cursorWorldPos.y;
            if (settings.grid.enabled && settings.snap.grid) {
              if (settings.grid.type === 'hex-flat' || settings.grid.type === 'hex-pointy') {
                const s = snapToHexGrid(cursorWorldPos.x, cursorWorldPos.y, settings.grid.size, settings.grid.type, settings.grid.offsetX, settings.grid.offsetY);
                snapX = s.point.x;
                snapY = s.point.y;
              } else if (settings.grid.type === 'octagon') {
                const s = snapToOctagonGrid(cursorWorldPos.x, cursorWorldPos.y, settings.grid.size, settings.grid.gap, settings.grid.offsetX, settings.grid.offsetY);
                snapX = s.point.x;
                snapY = s.point.y;
              } else {
                const s = snapToSquareGrid(cursorWorldPos.x, cursorWorldPos.y, settings.grid.size, settings.grid.gap, settings.grid.offsetX, settings.grid.offsetY);
                snapX = s.x;
                snapY = s.y;
              }
            }
            const stampIcon = activeStamp?.icon || '📍';
            const stampLabel = activeStamp?.label || '地标图章';
            const pillWidth = Math.max(46, stampLabel.length * 12 + 16);
            return (
              <Group x={snapX} y={snapY} opacity={0.88}>
                {/* 1:1 match with ElementRenderer marker disc & halo */}
                <Circle
                  radius={16}
                  fill="rgba(229, 62, 62, 0.22)"
                />
                <Circle
                  radius={13}
                  fill="rgba(24, 21, 38, 0.92)"
                  stroke="#e53e3e"
                  strokeWidth={1.5}
                  dash={[3, 3]}
                />
                <Text
                  text={stampIcon}
                  fontSize={18}
                  offsetX={9}
                  offsetY={10}
                />
                <Group y={16}>
                  <Rect
                    x={-pillWidth / 2}
                    y={0}
                    width={pillWidth}
                    height={20}
                    fill="rgba(15, 23, 42, 0.92)"
                    stroke="#e53e3e"
                    strokeWidth={1}
                    cornerRadius={4}
                  />
                  <Text
                    text={stampLabel}
                    x={-pillWidth / 2}
                    y={3}
                    width={pillWidth}
                    align="center"
                    fontSize={11}
                    fontStyle="600"
                    fill="#ffffff"
                    fontFamily="sans-serif"
                  />
                </Group>
              </Group>
            );
          })()}

          {/* Region / Territory Tile Hover Ghost Preview */}
          {tool === 'region' && cursorWorldPos && (() => {
            let snapX = cursorWorldPos.x;
            let snapY = cursorWorldPos.y;
            const isPointy = settings.grid.type === 'hex-pointy';
            const isSquare = settings.grid.type === 'square';
            const isOctagon = settings.grid.type === 'octagon';

            const clickedTileEl = elements.find((el) => {
              if (el.type !== 'tile') return false;
              const halfW = (el.transform.width ?? 50) / 2;
              const halfH = (el.transform.height ?? 50) / 2;
              return (
                Math.abs(cursorWorldPos.x - el.transform.x) <= halfW * 1.15 &&
                Math.abs(cursorWorldPos.y - el.transform.y) <= halfH * 1.15
              );
            });

            if (clickedTileEl) {
              snapX = clickedTileEl.transform.x;
              snapY = clickedTileEl.transform.y;
            } else if (settings.grid.type === 'hex-flat' || settings.grid.type === 'hex-pointy') {
              const s = snapToHexGrid(cursorWorldPos.x, cursorWorldPos.y, settings.grid.size, settings.grid.type, settings.grid.offsetX, settings.grid.offsetY);
              snapX = s.point.x;
              snapY = s.point.y;
            } else if (settings.grid.type === 'octagon') {
              const s = snapToOctagonGrid(cursorWorldPos.x, cursorWorldPos.y, settings.grid.size, settings.grid.gap, settings.grid.offsetX, settings.grid.offsetY);
              snapX = s.point.x;
              snapY = s.point.y;
            } else {
              const s = snapToSquareGrid(cursorWorldPos.x, cursorWorldPos.y, settings.grid.size, settings.grid.gap, settings.grid.offsetX, settings.grid.offsetY);
              snapX = s.x;
              snapY = s.y;
            }

            const w = isPointy ? Math.sqrt(3) * (settings.grid.size || 40) : (settings.grid.size || 40) * 2;
            const h = isPointy ? (settings.grid.size || 40) * 2 : Math.sqrt(3) * (settings.grid.size || 40);
            const radius = isPointy ? Math.max(10, h / 2) : Math.max(10, w / 2);
            const corners = isPointy
              ? getHexPointyCorners(0, 0, radius)
              : getHexFlatCorners(0, 0, radius);

            return (
              <Group x={snapX} y={snapY} opacity={0.85} listening={false}>
                {!isSquare && !isOctagon ? (
                  <Shape
                    sceneFunc={(context, shape) => {
                      context.beginPath();
                      context.moveTo(corners[0]!.x, corners[0]!.y);
                      for (let i = 1; i < corners.length; i++) {
                        context.lineTo(corners[i]!.x, corners[i]!.y);
                      }
                      context.closePath();
                      context.fillStrokeShape(shape);
                    }}
                    fill="rgba(59, 130, 246, 0.25)"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    dash={[4, 4]}
                  />
                ) : (
                  <Rect
                    x={-w / 2}
                    y={-h / 2}
                    width={w}
                    height={h}
                    fill="rgba(59, 130, 246, 0.25)"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    dash={[4, 4]}
                  />
                )}
                <Group y={16}>
                  <Rect
                    x={-56}
                    y={0}
                    width={112}
                    height={20}
                    fill="rgba(15, 23, 42, 0.9)"
                    stroke="#3b82f6"
                    strokeWidth={1}
                    cornerRadius={4}
                  />
                  <Text
                    text="点击圈选/移除势力"
                    x={-56}
                    y={3}
                    width={112}
                    align="center"
                    fontSize={11}
                    fontStyle="600"
                    fill="#93c5fd"
                    fontFamily="sans-serif"
                  />
                </Group>
              </Group>
            );
          })()}

          {/* Tile Hover Placement Preview (Strictly matches grid cell shape) */}
          {tool === 'tile' && brushHoverPos && (() => {
            let snapX = brushHoverPos.x;
            let snapY = brushHoverPos.y;
            let octKind: 'octagon' | 'square_gap' = 'octagon';
            if (settings.grid.enabled && settings.snap.grid) {
              if (settings.grid.type === 'hex-flat' || settings.grid.type === 'hex-pointy') {
                const s = snapToHexGrid(brushHoverPos.x, brushHoverPos.y, settings.grid.size, settings.grid.type, settings.grid.offsetX, settings.grid.offsetY);
                snapX = s.point.x;
                snapY = s.point.y;
              } else if (settings.grid.type === 'octagon') {
                const s = snapToOctagonGrid(brushHoverPos.x, brushHoverPos.y, settings.grid.size, settings.grid.gap, settings.grid.offsetX, settings.grid.offsetY);
                snapX = s.point.x;
                snapY = s.point.y;
                octKind = s.kind;
              } else {
                const s = snapToSquareGrid(brushHoverPos.x, brushHoverPos.y, settings.grid.size, settings.grid.gap, settings.grid.offsetX, settings.grid.offsetY);
                snapX = s.x;
                snapY = s.y;
              }
            }

            const isPointy = settings.grid.enabled && settings.grid.type === 'hex-pointy';
            const isFlat = settings.grid.enabled && settings.grid.type === 'hex-flat';
            const isSquare = settings.grid.enabled && settings.grid.type === 'square';
            const isOctagon = settings.grid.enabled && settings.grid.type === 'octagon';
            const previewFill = brushPreset.fill.type === 'color' ? brushPreset.fill.color : '#386641';
            const previewStroke = '#ffffff';

            if (isSquare) {
              const sz = settings.grid.size || 40;
              return (
                <Rect
                  x={snapX - sz / 2}
                  y={snapY - sz / 2}
                  width={sz}
                  height={sz}
                  fill={previewFill}
                  opacity={0.45}
                  stroke={previewStroke}
                  strokeWidth={1.5}
                  dash={[4, 3]}
                />
              );
            }

            if (isOctagon) {
              const octRadius = (settings.grid.size || 40) * Math.cos(Math.PI / 8);
              return (
                <Shape
                  x={snapX}
                  y={snapY}
                  sceneFunc={(context, shape) => {
                    const corners = octKind === 'square_gap'
                      ? getSquareGapCorners(0, 0, settings.grid.size || 40)
                      : getOctagonCorners(0, 0, octRadius);
                    context.beginPath();
                    context.moveTo(corners[0]!.x, corners[0]!.y);
                    for (let i = 1; i < corners.length; i++) {
                      context.lineTo(corners[i]!.x, corners[i]!.y);
                    }
                    context.closePath();
                    context.fillStrokeShape(shape);
                  }}
                  fill={previewFill}
                  opacity={0.45}
                  stroke={previewStroke}
                  strokeWidth={1.5}
                  dash={[4, 3]}
                />
              );
            }

            if (isPointy || isFlat) {
              const hexRadius = settings.grid.size || 40;
              return (
                <Shape
                  x={snapX}
                  y={snapY}
                  sceneFunc={(context, shape) => {
                    const corners = isPointy
                      ? getHexPointyCorners(0, 0, hexRadius)
                      : getHexFlatCorners(0, 0, hexRadius);
                    context.beginPath();
                    context.moveTo(corners[0]!.x, corners[0]!.y);
                    for (let i = 1; i < corners.length; i++) {
                      context.lineTo(corners[i]!.x, corners[i]!.y);
                    }
                    context.closePath();
                    context.fillStrokeShape(shape);
                  }}
                  fill={previewFill}
                  opacity={0.45}
                  stroke={previewStroke}
                  strokeWidth={1.5}
                  dash={[4, 3]}
                />
              );
            }

            return (
              <Circle
                x={snapX}
                y={snapY}
                radius={(settings.grid.size || 40) * 0.85}
                fill={previewFill}
                opacity={0.45}
                stroke={previewStroke}
                strokeWidth={1.5}
                dash={[4, 3]}
              />
            );
          })()}

          {/* Brush / Eraser Radius Circle Preview (Snaps center to grid cell center) */}
          {(tool === 'brush' || tool === 'eraser') && brushHoverPos && (() => {
            let brushX = brushHoverPos.x;
            let brushY = brushHoverPos.y;
            if (settings.grid.enabled && settings.snap.grid) {
              if (settings.grid.type === 'hex-flat' || settings.grid.type === 'hex-pointy') {
                const s = snapToHexGrid(brushHoverPos.x, brushHoverPos.y, settings.grid.size, settings.grid.type, settings.grid.offsetX, settings.grid.offsetY);
                brushX = s.point.x;
                brushY = s.point.y;
              } else if (settings.grid.type === 'octagon') {
                const s = snapToOctagonGrid(brushHoverPos.x, brushHoverPos.y, settings.grid.size, settings.grid.gap, settings.grid.offsetX, settings.grid.offsetY);
                brushX = s.point.x;
                brushY = s.point.y;
              } else {
                const s = snapToSquareGrid(brushHoverPos.x, brushHoverPos.y, settings.grid.size, settings.grid.gap, settings.grid.offsetX, settings.grid.offsetY);
                brushX = s.x;
                brushY = s.y;
              }
            }
            const isEraser = tool === 'eraser';
            return (
              <Circle
                x={brushX}
                y={brushY}
                radius={
                  settings.grid.enabled && (settings.grid.type === 'hex-flat' || settings.grid.type === 'hex-pointy')
                    ? (getRingCount(brushRadius) === 0
                        ? settings.grid.size * 0.95
                        : (getRingCount(brushRadius) * 1.732 + 0.95) * settings.grid.size)
                    : settings.grid.enabled && settings.grid.type === 'square'
                    ? (getRingCount(brushRadius) + 0.5) * (settings.grid.size + settings.grid.gap) * Math.SQRT2
                    : Math.max(20, brushRadius * 20)
                }
                stroke={isEraser ? '#ef4444' : '#fbbf24'}
                {...(isEraser ? { fill: 'rgba(239, 68, 68, 0.08)' } : {})}
                strokeWidth={1.5}
                dash={isEraser ? [4, 3] : [5, 4]}
                opacity={0.85}
              />
            );
          })()}

          {/* Drag & Drop Target Position Preview (Strictly matches grid cell shape) */}
          {dragOverPos && (() => {
            const isPointy = settings.grid.enabled && settings.grid.type === 'hex-pointy';
            const isFlat = settings.grid.enabled && settings.grid.type === 'hex-flat';
            const isSquare = settings.grid.enabled && settings.grid.type === 'square';
            const isOctagon = settings.grid.enabled && settings.grid.type === 'octagon';

            if (isSquare) {
              const sz = settings.grid.size || 40;
              return (
                <Rect
                  x={dragOverPos.x - sz / 2}
                  y={dragOverPos.y - sz / 2}
                  width={sz}
                  height={sz}
                  fill="rgba(56, 189, 248, 0.25)"
                  stroke="#38bdf8"
                  strokeWidth={2}
                  dash={[4, 4]}
                />
              );
            }
            if (isOctagon) {
              const octRadius = (settings.grid.size || 40) * Math.cos(Math.PI / 8);
              return (
                <Shape
                  x={dragOverPos.x}
                  y={dragOverPos.y}
                  sceneFunc={(context, shape) => {
                    const corners = dragOverPos.kind === 'square_gap'
                      ? getSquareGapCorners(0, 0, settings.grid.size || 40)
                      : getOctagonCorners(0, 0, octRadius);
                    context.beginPath();
                    context.moveTo(corners[0]!.x, corners[0]!.y);
                    for (let i = 1; i < corners.length; i++) {
                      context.lineTo(corners[i]!.x, corners[i]!.y);
                    }
                    context.closePath();
                    context.fillStrokeShape(shape);
                  }}
                  fill="rgba(56, 189, 248, 0.25)"
                  stroke="#38bdf8"
                  strokeWidth={2}
                  dash={[4, 4]}
                />
              );
            }
            if (isPointy || isFlat) {
              const hexRadius = settings.grid.size || 40;
              return (
                <Shape
                  x={dragOverPos.x}
                  y={dragOverPos.y}
                  sceneFunc={(context, shape) => {
                    const corners = isPointy
                      ? getHexPointyCorners(0, 0, hexRadius)
                      : getHexFlatCorners(0, 0, hexRadius);
                    context.beginPath();
                    context.moveTo(corners[0]!.x, corners[0]!.y);
                    for (let i = 1; i < corners.length; i++) {
                      context.lineTo(corners[i]!.x, corners[i]!.y);
                    }
                    context.closePath();
                    context.fillStrokeShape(shape);
                  }}
                  fill="rgba(56, 189, 248, 0.25)"
                  stroke="#38bdf8"
                  strokeWidth={2}
                  dash={[4, 4]}
                />
              );
            }
            return (
              <Circle
                x={dragOverPos.x}
                y={dragOverPos.y}
                radius={settings.grid.size * 0.9}
                stroke="#38bdf8"
                strokeWidth={2}
                fill="rgba(56, 189, 248, 0.25)"
                dash={[4, 4]}
              />
            );
          })()}
        </Layer>
      </Stage>
    </div>
  );
};
