'use client';

import React from 'react';
import { Shape } from 'react-konva';
import type { MapSettings } from '../../../lib/types';
import type { Rect } from '../utils/geometry';
import {
  evenQToPixel,
  evenRToPixel,
  getHexFlatCorners,
  getHexPointyCorners,
} from '../utils/hex';
import { getOctagonCorners } from '../utils/octagon';

interface GridRendererProps {
  settings: MapSettings;
  visibleBounds: Rect;
  mapWidth: number;
  mapHeight: number;
}

export const GridRenderer: React.FC<GridRendererProps> = ({
  settings,
  visibleBounds,
}) => {
  const { grid } = settings;
  if (!grid.enabled || grid.size <= 0) return null;

  // Render grid seamlessly over the full visible viewport (infinite grid in all directions)
  const drawMinX = Math.floor(visibleBounds.x);
  const drawMaxX = Math.ceil(visibleBounds.x + visibleBounds.width);
  const drawMinY = Math.floor(visibleBounds.y);
  const drawMaxY = Math.ceil(visibleBounds.y + visibleBounds.height);

  return (
    <Shape
      listening={false}
      stroke={grid.color || '#52525b'}
      strokeWidth={1}
      opacity={grid.opacity ?? 0.4}
      sceneFunc={(context, shape) => {
        context.beginPath();

        if (grid.type === 'square') {
          const step = grid.size + grid.gap;
          const startX = Math.floor((drawMinX - grid.offsetX) / step) * step + grid.offsetX;
          const startY = Math.floor((drawMinY - grid.offsetY) / step) * step + grid.offsetY;

          for (let x = startX; x <= drawMaxX; x += step) {
            context.moveTo(x, drawMinY);
            context.lineTo(x, drawMaxY);
          }

          for (let y = startY; y <= drawMaxY; y += step) {
            context.moveTo(drawMinX, y);
            context.lineTo(drawMaxX, y);
          }
        } else if (grid.type === 'hex-flat') {
          // Flat-top: Even-Q Offset Coordinates
          const colStep = 1.5 * grid.size;
          const rowStep = Math.sqrt(3) * grid.size;

          const minCol = Math.floor((drawMinX - grid.offsetX) / colStep) - 1;
          const maxCol = Math.ceil((drawMaxX - grid.offsetX) / colStep) + 1;

          for (let col = minCol; col <= maxCol; col++) {
            const yOffset = col % 2 !== 0 ? rowStep / 2 : 0;
            const minRow = Math.floor((drawMinY - grid.offsetY - yOffset) / rowStep) - 1;
            const maxRow = Math.ceil((drawMaxY - grid.offsetY - yOffset) / rowStep) + 1;

            for (let row = minRow; row <= maxRow; row++) {
              const center = evenQToPixel(col, row, grid.size, grid.offsetX, grid.offsetY);
              if (
                center.x < drawMinX - grid.size ||
                center.x > drawMaxX + grid.size ||
                center.y < drawMinY - grid.size ||
                center.y > drawMaxY + grid.size
              ) {
                continue;
              }
              const corners = getHexFlatCorners(center.x, center.y, grid.size);
              context.moveTo(corners[0]!.x, corners[0]!.y);
              for (let i = 1; i < corners.length; i++) {
                context.lineTo(corners[i]!.x, corners[i]!.y);
              }
              context.closePath();
            }
          }
        } else if (grid.type === 'hex-pointy') {
          // Pointy-top: Even-R Offset Coordinates
          const rowStep = 1.5 * grid.size;
          const colStep = Math.sqrt(3) * grid.size;

          const minRow = Math.floor((drawMinY - grid.offsetY) / rowStep) - 1;
          const maxRow = Math.ceil((drawMaxY - grid.offsetY) / rowStep) + 1;

          for (let row = minRow; row <= maxRow; row++) {
            const xOffset = row % 2 !== 0 ? colStep / 2 : 0;
            const minCol = Math.floor((drawMinX - grid.offsetX - xOffset) / colStep) - 1;
            const maxCol = Math.ceil((drawMaxX - grid.offsetX - xOffset) / colStep) + 1;

            for (let col = minCol; col <= maxCol; col++) {
              const center = evenRToPixel(col, row, grid.size, grid.offsetX, grid.offsetY);
              if (
                center.x < drawMinX - grid.size ||
                center.x > drawMaxX + grid.size ||
                center.y < drawMinY - grid.size ||
                center.y > drawMaxY + grid.size
              ) {
                continue;
              }
              const corners = getHexPointyCorners(center.x, center.y, grid.size);
              context.moveTo(corners[0]!.x, corners[0]!.y);
              for (let i = 1; i < corners.length; i++) {
                context.lineTo(corners[i]!.x, corners[i]!.y);
              }
              context.closePath();
            }
          }
        } else if (grid.type === 'triangle') {
          const h = (Math.sqrt(3) / 2) * grid.size;
          const halfSize = grid.size / 2;

          const startRow = Math.floor((drawMinY - grid.offsetY) / h) - 1;
          const endRow = Math.ceil((drawMaxY - grid.offsetY) / h) + 1;
          const startCol = Math.floor((drawMinX - grid.offsetX) / halfSize) - 1;
          const endCol = Math.ceil((drawMaxX - grid.offsetX) / halfSize) + 1;

          for (let r = startRow; r <= endRow; r++) {
            for (let c = startCol; c <= endCol; c++) {
              const inverted = (r + c) % 2 !== 0;
              const x = grid.offsetX + c * halfSize;
              const y = grid.offsetY + r * h;

              if (inverted) {
                context.moveTo(x - halfSize, y);
                context.lineTo(x + halfSize, y);
                context.lineTo(x, y + h);
                context.closePath();
              } else {
                context.moveTo(x, y);
                context.lineTo(x + halfSize, y + h);
                context.lineTo(x - halfSize, y + h);
                context.closePath();
              }
            }
          }
        } else if (grid.type === 'octagon') {
          // Regular Octagon Grid (Truncated square tiling 4.8.8)
          const inradius = grid.size * Math.cos(Math.PI / 8);
          const step = inradius * 2 + grid.gap;

          const minCol = Math.floor((drawMinX - grid.offsetX) / step) - 1;
          const maxCol = Math.ceil((drawMaxX - grid.offsetX) / step) + 1;
          const minRow = Math.floor((drawMinY - grid.offsetY) / step) - 1;
          const maxRow = Math.ceil((drawMaxY - grid.offsetY) / step) + 1;

          for (let col = minCol; col <= maxCol; col++) {
            for (let row = minRow; row <= maxRow; row++) {
              const centerX = col * step + grid.offsetX;
              const centerY = row * step + grid.offsetY;

              if (
                centerX < drawMinX - grid.size ||
                centerX > drawMaxX + grid.size ||
                centerY < drawMinY - grid.size ||
                centerY > drawMaxY + grid.size
              ) {
                continue;
              }

              const corners = getOctagonCorners(centerX, centerY, grid.size);
              context.moveTo(corners[0]!.x, corners[0]!.y);
              for (let i = 1; i < corners.length; i++) {
                context.lineTo(corners[i]!.x, corners[i]!.y);
              }
              context.closePath();
            }
          }
        }

        context.strokeShape(shape);
      }}
    />
  );
};
