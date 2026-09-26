import type { Point } from '../utils/geometry';
import type { MapElement, TilePreset } from '../../../lib/types';


export function snapToSquareGrid(
  x: number,
  y: number,
  size: number,
  gap = 0,
  offsetX = 0,
  offsetY = 0
): Point {
  const step = size + gap;
  const half = size / 2;
  const relX = x - offsetX - half;
  const relY = y - offsetY - half;
  const snappedX = Math.round(relX / step) * step + offsetX + half;
  const snappedY = Math.round(relY / step) * step + offsetY + half;
  return { x: snappedX, y: snappedY };
}

export function generateSquareTiles(
  cols: number,
  rows: number,
  size: number,
  gap: number,
  startX: number,
  startY: number,
  mapId: string,
  layerId: string,
  preset?: TilePreset,
  mapWidth?: number,
  mapHeight?: number
): MapElement[] {
  const elements: MapElement[] = [];
  const step = size + gap;
  const half = size / 2;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const centerX = startX + c * step + half;
      const centerY = startY + r * step + half;

      // 边界约束
      if (mapWidth !== undefined && mapHeight !== undefined) {
        if (centerX - half < 0 || centerX + half > mapWidth || centerY - half < 0 || centerY + half > mapHeight) {
          continue;
        }
      }

      const id = `tile-sq-${r}-${c}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

      elements.push({
        id,
        mapId,
        layerId,
        type: 'tile',
        transform: {
          x: centerX,
          y: centerY,
          width: size,
          height: size,
          rotation: 0,
        },
        style: {
          fillColor: preset?.fill.type === 'color' ? preset.fill.color : '#4a5568',
          fillOpacity: 1,
          strokeColor: preset?.strokeColor || '#2d3748',
          strokeWidth: preset?.strokeWidth ?? 1,
          strokeStyle: 'solid',
        },
        data: {
          shape: 'square',
          grid: { row: r, column: c },
          fill: preset ? preset.fill : { type: 'color', color: '#4a5568' },
        },
        categoryId: preset?.category,
        visible: true,
        locked: false,
        zIndex: 1,
      });
    }
  }

  return elements;
}
