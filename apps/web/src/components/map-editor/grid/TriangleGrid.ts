import type { Point } from '../utils/geometry';
import type { MapElement, TilePreset } from '../../../lib/types';

export function snapToTriangleGrid(
  x: number,
  y: number,
  size: number,
  offsetX = 0,
  offsetY = 0
): { point: Point; inverted: boolean } {
  const h = (Math.sqrt(3) / 2) * size;
  const relX = x - offsetX;
  const relY = y - offsetY;

  const row = Math.floor(relY / h);
  const halfStep = size / 2;
  const col = Math.floor(relX / halfStep);
  const inverted = (row + col) % 2 !== 0;

  const centerX = col * halfStep + halfStep / 2 + offsetX;
  const centerY = row * h + h / 2 + offsetY;

  return { point: { x: centerX, y: centerY }, inverted };
}

export function generateTriangleTiles(
  cols: number,
  rows: number,
  size: number,
  startX: number,
  startY: number,
  mapId: string,
  layerId: string,
  preset?: TilePreset,
  mapWidth?: number,
  mapHeight?: number
): MapElement[] {
  const elements: MapElement[] = [];
  const h = (Math.sqrt(3) / 2) * size;
  const halfSize = size / 2;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols * 2; c++) {
      const inverted = (r + c) % 2 !== 0;
      const centerX = startX + c * halfSize + halfSize;
      const centerY = startY + r * h + h / 2;

      // 边界约束
      if (mapWidth !== undefined && mapHeight !== undefined) {
        if (centerX - halfSize < 0 || centerX + halfSize > mapWidth || centerY - h / 2 < 0 || centerY + h / 2 > mapHeight) {
          continue;
        }
      }

      const id = `tile-tri-${r}-${c}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

      elements.push({
        id,
        mapId,
        layerId,
        type: 'tile',
        transform: {
          x: centerX,
          y: centerY,
          width: size,
          height: h,
          rotation: inverted ? 180 : 0,
        },
        style: {
          fillColor: preset?.fill.type === 'color' ? preset.fill.color : '#319795',
          fillOpacity: 1,
          strokeColor: preset?.strokeColor || '#234e52',
          strokeWidth: preset?.strokeWidth ?? 1,
          strokeStyle: 'solid',
        },
        data: {
          shape: 'triangle',
          inverted,
          grid: { row: r, column: c },
          fill: preset ? preset.fill : { type: 'color', color: '#319795' },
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
