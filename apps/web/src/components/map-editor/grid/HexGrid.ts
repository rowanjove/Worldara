import type { Point } from '../utils/geometry';
import {
  evenQToPixel,
  pixelToEvenQ,
  evenRToPixel,
  pixelToEvenR,
} from '../utils/hex';
import type { MapElement, TilePreset } from '../../../lib/types';

export function snapToHexGrid(
  x: number,
  y: number,
  size: number,
  type: 'hex-flat' | 'hex-pointy',
  offsetX = 0,
  offsetY = 0
): { point: Point; q: number; r: number } {
  if (type === 'hex-flat') {
    const coord = pixelToEvenQ(x, y, size, offsetX, offsetY);
    const center = evenQToPixel(coord.col, coord.row, size, offsetX, offsetY);
    return { point: center, q: coord.col, r: coord.row };
  } else {
    const coord = pixelToEvenR(x, y, size, offsetX, offsetY);
    const center = evenRToPixel(coord.col, coord.row, size, offsetX, offsetY);
    return { point: center, q: coord.col, r: coord.row };
  }
}

export function generateHexTiles(
  cols: number,
  rows: number,
  size: number,
  gap: number,
  startX: number,
  startY: number,
  type: 'hex-flat' | 'hex-pointy',
  mapId: string,
  layerId: string,
  preset?: TilePreset,
  mapWidth?: number,
  mapHeight?: number
): MapElement[] {
  const elements: MapElement[] = [];
  const width = type === 'hex-flat' ? size * 2 : Math.sqrt(3) * size;
  const height = type === 'hex-flat' ? Math.sqrt(3) * size : size * 2;
  const halfW = width / 2;
  const halfH = height / 2;

  if (type === 'hex-flat') {
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        const center = evenQToPixel(c, r, size, startX, startY);
        const x = center.x;
        const y = center.y;

        // 边界约束：中心点在画布边界及贴边范围内，边缘由 Layer 裁切
        if (mapWidth !== undefined && mapHeight !== undefined) {
          if (x < -halfW * 0.5 || x > mapWidth + halfW * 0.5 || y < -halfH * 0.5 || y > mapHeight + halfH * 0.5) {
            continue;
          }
        }

        const id = `tile-hex-${r}-${c}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

        elements.push({
          id,
          mapId,
          layerId,
          type: 'tile',
          transform: {
            x,
            y,
            width,
            height,
            rotation: 0,
          },
          style: {
            fillColor: preset?.fill.type === 'color' ? preset.fill.color : '#386641',
            fillOpacity: 1,
            strokeColor: preset?.strokeColor || '#284d30',
            strokeWidth: preset?.strokeWidth ?? 1,
            strokeStyle: 'solid',
          },
          data: {
            shape: 'hexagon',
            hexType: type,
            grid: { q: c, r: r, row: r, column: c },
            fill: preset ? preset.fill : { type: 'color', color: '#386641' },
          },
          categoryId: preset?.category,
          visible: true,
          locked: false,
          zIndex: 1,
        });
      }
    }
  } else {
    // Pointy-topped
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const center = evenRToPixel(c, r, size, startX, startY);
        const x = center.x;
        const y = center.y;

        // 边界约束：中心点在画布边界及贴边范围内，边缘由 Layer 裁切
        if (mapWidth !== undefined && mapHeight !== undefined) {
          if (x < -halfW * 0.5 || x > mapWidth + halfW * 0.5 || y < -halfH * 0.5 || y > mapHeight + halfH * 0.5) {
            continue;
          }
        }

        const id = `tile-hex-${r}-${c}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

        elements.push({
          id,
          mapId,
          layerId,
          type: 'tile',
          transform: {
            x,
            y,
            width,
            height,
            rotation: 0,
          },
          style: {
            fillColor: preset?.fill.type === 'color' ? preset.fill.color : '#386641',
            fillOpacity: 1,
            strokeColor: preset?.strokeColor || '#284d30',
            strokeWidth: preset?.strokeWidth ?? 1,
            strokeStyle: 'solid',
          },
          data: {
            shape: 'hexagon',
            hexType: type,
            grid: { q: c, r: r, row: r, column: c },
            fill: preset ? preset.fill : { type: 'color', color: '#386641' },
          },
          categoryId: preset?.category,
          visible: true,
          locked: false,
          zIndex: 1,
        });
      }
    }
  }

  return elements;
}
