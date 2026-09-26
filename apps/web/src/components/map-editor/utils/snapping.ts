import type { Point, Rect } from './geometry';
import type { MapSettings, MapElement } from '../../../lib/types';
import type { SnapGuide } from '../types';
import { snapToSquareGrid } from '../grid/SquareGrid';
import { snapToHexGrid } from '../grid/HexGrid';
import { snapToTriangleGrid } from '../grid/TriangleGrid';

const SNAP_THRESHOLD = 8; // in screen pixels / world units

export interface SnapResult {
  x: number;
  y: number;
  guides: SnapGuide[];
}

export function computeSnap(
  draggedRect: Rect,
  otherElements: MapElement[],
  settings: MapSettings,
  activeElementId?: string
): SnapResult {
  let snapX = draggedRect.x;
  let snapY = draggedRect.y;
  const guides: SnapGuide[] = [];

  // 1. Snap to Grid
  if (settings.grid.enabled && settings.grid.snap && settings.snap.grid) {
    const { type, size, gap, offsetX, offsetY } = settings.grid;
    if (type === 'square') {
      const snapped = snapToSquareGrid(draggedRect.x, draggedRect.y, size, gap, offsetX, offsetY);
      if (Math.abs(snapped.x - draggedRect.x) <= SNAP_THRESHOLD) snapX = snapped.x;
      if (Math.abs(snapped.y - draggedRect.y) <= SNAP_THRESHOLD) snapY = snapped.y;
    } else if (type === 'hex-flat' || type === 'hex-pointy') {
      const snapped = snapToHexGrid(draggedRect.x, draggedRect.y, size, type, offsetX, offsetY);
      if (Math.abs(snapped.point.x - draggedRect.x) <= SNAP_THRESHOLD) snapX = snapped.point.x;
      if (Math.abs(snapped.point.y - draggedRect.y) <= SNAP_THRESHOLD) snapY = snapped.point.y;
    } else if (type === 'triangle') {
      const snapped = snapToTriangleGrid(draggedRect.x, draggedRect.y, size, offsetX, offsetY);
      if (Math.abs(snapped.point.x - draggedRect.x) <= SNAP_THRESHOLD) snapX = snapped.point.x;
      if (Math.abs(snapped.point.y - draggedRect.y) <= SNAP_THRESHOLD) snapY = snapped.point.y;
    }
  }

  // 2. Snap to Elements (Centers and Edges)
  if (settings.snap.elements) {
    const activeEl = activeElementId ? otherElements.find((e) => e.id === activeElementId) : undefined;
    const isDraggedCenter = activeEl ? (activeEl.type === 'tile' || activeEl.type === 'marker') : false;

    const dCenter = isDraggedCenter ? snapX : snapX + draggedRect.width / 2;
    const dLeft = isDraggedCenter ? snapX - draggedRect.width / 2 : snapX;
    const dRight = isDraggedCenter ? snapX + draggedRect.width / 2 : snapX + draggedRect.width;

    const dMiddle = isDraggedCenter ? snapY : snapY + draggedRect.height / 2;
    const dTop = isDraggedCenter ? snapY - draggedRect.height / 2 : snapY;
    const dBottom = isDraggedCenter ? snapY + draggedRect.height / 2 : snapY + draggedRect.height;

    for (const el of otherElements) {
      if (el.id === activeElementId || !el.visible) continue;
      const isTargetCenter = el.type === 'tile' || el.type === 'marker';
      const tW = el.transform.width ?? 60;
      const tH = el.transform.height ?? 60;
      const tCenter = isTargetCenter ? el.transform.x : el.transform.x + tW / 2;
      const tLeft = isTargetCenter ? el.transform.x - tW / 2 : el.transform.x;
      const tRight = isTargetCenter ? el.transform.x + tW / 2 : el.transform.x + tW;

      const tMiddle = isTargetCenter ? el.transform.y : el.transform.y + tH / 2;
      const tTop = isTargetCenter ? el.transform.y - tH / 2 : el.transform.y;
      const tBottom = isTargetCenter ? el.transform.y + tH / 2 : el.transform.y + tH;

      // X-axis alignment
      if (settings.snap.centers && Math.abs(dCenter - tCenter) <= SNAP_THRESHOLD) {
        snapX = isDraggedCenter ? tCenter : tCenter - draggedRect.width / 2;
        guides.push({
          orientation: 'vertical',
          position: tCenter,
          start: Math.min(dTop, tTop) - 20,
          end: Math.max(dBottom, tBottom) + 20,
        });
      } else if (settings.snap.edges) {
        if (Math.abs(dLeft - tLeft) <= SNAP_THRESHOLD) {
          snapX = isDraggedCenter ? tLeft + draggedRect.width / 2 : tLeft;
          guides.push({ orientation: 'vertical', position: tLeft, start: Math.min(dTop, tTop) - 20, end: Math.max(dBottom, tBottom) + 20 });
        } else if (Math.abs(dRight - tRight) <= SNAP_THRESHOLD) {
          snapX = isDraggedCenter ? tRight - draggedRect.width / 2 : tRight - draggedRect.width;
          guides.push({ orientation: 'vertical', position: tRight, start: Math.min(dTop, tTop) - 20, end: Math.max(dBottom, tBottom) + 20 });
        } else if (Math.abs(dLeft - tRight) <= SNAP_THRESHOLD) {
          snapX = isDraggedCenter ? tRight + draggedRect.width / 2 : tRight;
          guides.push({ orientation: 'vertical', position: tRight, start: Math.min(dTop, tTop) - 20, end: Math.max(dBottom, tBottom) + 20 });
        } else if (Math.abs(dRight - tLeft) <= SNAP_THRESHOLD) {
          snapX = isDraggedCenter ? tLeft - draggedRect.width / 2 : tLeft - draggedRect.width;
          guides.push({ orientation: 'vertical', position: tLeft, start: Math.min(dTop, tTop) - 20, end: Math.max(dBottom, tBottom) + 20 });
        }
      }

      // Y-axis alignment
      if (settings.snap.centers && Math.abs(dMiddle - tMiddle) <= SNAP_THRESHOLD) {
        snapY = isDraggedCenter ? tMiddle : tMiddle - draggedRect.height / 2;
        guides.push({
          orientation: 'horizontal',
          position: tMiddle,
          start: Math.min(dLeft, tLeft) - 20,
          end: Math.max(dRight, tRight) + 20,
        });
      } else if (settings.snap.edges) {
        if (Math.abs(dTop - tTop) <= SNAP_THRESHOLD) {
          snapY = isDraggedCenter ? tTop + draggedRect.height / 2 : tTop;
          guides.push({ orientation: 'horizontal', position: tTop, start: Math.min(dLeft, tLeft) - 20, end: Math.max(dRight, tRight) + 20 });
        } else if (Math.abs(dBottom - tBottom) <= SNAP_THRESHOLD) {
          snapY = isDraggedCenter ? tBottom - draggedRect.height / 2 : tBottom - draggedRect.height;
          guides.push({ orientation: 'horizontal', position: tBottom, start: Math.min(dLeft, tLeft) - 20, end: Math.max(dRight, tRight) + 20 });
        } else if (Math.abs(dTop - tBottom) <= SNAP_THRESHOLD) {
          snapY = isDraggedCenter ? tBottom + draggedRect.height / 2 : tBottom;
          guides.push({ orientation: 'horizontal', position: tBottom, start: Math.min(dLeft, tLeft) - 20, end: Math.max(dRight, tRight) + 20 });
        } else if (Math.abs(dBottom - tTop) <= SNAP_THRESHOLD) {
          snapY = isDraggedCenter ? tTop - draggedRect.height / 2 : tTop - draggedRect.height;
          guides.push({ orientation: 'horizontal', position: tTop, start: Math.min(dLeft, tLeft) - 20, end: Math.max(dRight, tRight) + 20 });
        }
      }
    }
  }

  return { x: snapX, y: snapY, guides };
}
