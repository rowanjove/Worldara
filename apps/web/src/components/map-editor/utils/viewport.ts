import type { Point, Rect } from './geometry';
import type { ViewportState } from '../types';

export const MIN_ZOOM = 0.1;
export const MAX_ZOOM = 8.0;

export function screenToWorld(screenPoint: Point, viewport: ViewportState): Point {
  return {
    x: (screenPoint.x - viewport.x) / viewport.zoom,
    y: (screenPoint.y - viewport.y) / viewport.zoom,
  };
}

export function worldToScreen(worldPoint: Point, viewport: ViewportState): Point {
  return {
    x: worldPoint.x * viewport.zoom + viewport.x,
    y: worldPoint.y * viewport.zoom + viewport.y,
  };
}

export function getVisibleWorldBounds(
  containerWidth: number,
  containerHeight: number,
  viewport: ViewportState,
  padding = 100
): Rect {
  const topLeft = screenToWorld({ x: -padding, y: -padding }, viewport);
  const bottomRight = screenToWorld(
    { x: containerWidth + padding, y: containerHeight + padding },
    viewport
  );

  return {
    x: topLeft.x,
    y: topLeft.y,
    width: bottomRight.x - topLeft.x,
    height: bottomRight.y - topLeft.y,
  };
}

export function calculateFitViewport(
  containerWidth: number,
  containerHeight: number,
  mapWidth: number,
  mapHeight: number,
  margin = 40
): ViewportState {
  if (containerWidth <= 0 || containerHeight <= 0 || mapWidth <= 0 || mapHeight <= 0) {
    return { x: 0, y: 0, zoom: 1 };
  }

  const availableWidth = Math.max(100, containerWidth - margin * 2);
  const availableHeight = Math.max(100, containerHeight - margin * 2);

  const zoomX = availableWidth / mapWidth;
  const zoomY = availableHeight / mapHeight;
  const zoom = Math.min(Math.max(Math.min(zoomX, zoomY), MIN_ZOOM), 2.0);

  const x = (containerWidth - mapWidth * zoom) / 2;
  const y = (containerHeight - mapHeight * zoom) / 2;

  return { x, y, zoom };
}

export function calculateZoomAtPointer(
  pointer: Point,
  oldViewport: ViewportState,
  zoomFactor: number
): ViewportState {
  const newZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, oldViewport.zoom * zoomFactor));
  const mousePointTo = {
    x: (pointer.x - oldViewport.x) / oldViewport.zoom,
    y: (pointer.y - oldViewport.y) / oldViewport.zoom,
  };

  const newPos = {
    x: pointer.x - mousePointTo.x * newZoom,
    y: pointer.y - mousePointTo.y * newZoom,
  };

  return {
    x: newPos.x,
    y: newPos.y,
    zoom: newZoom,
  };
}
