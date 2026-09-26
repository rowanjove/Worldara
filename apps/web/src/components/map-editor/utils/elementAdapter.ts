import type { MapElement, MapFeature, MapElementType } from '../../../lib/types';

export function featureToElement(feature: MapFeature, defaultLayerId = 'default'): MapElement {
  const props = (feature.properties || {}) as Record<string, unknown>;

  // If feature was already saved as a MapElement
  if (props.type && props.transform) {
    return {
      id: feature.id,
      mapId: feature.mapId,
      layerId: feature.layerId || defaultLayerId,
      type: props.type as MapElementType,
      transform: props.transform as MapElement['transform'],
      style: (props.style || {}) as Record<string, unknown>,
      data: (props.data || {}) as Record<string, unknown>,
      entityId: feature.entityId ?? undefined,
      categoryId: (props.categoryId as string) || undefined,
      visible: props.visible !== false,
      locked: Boolean(props.locked),
      zIndex: Number(props.zIndex) || 0,
      createdAt: (props.createdAt as string) || undefined,
      updatedAt: (props.updatedAt as string) || undefined,
    };
  }

  // Legacy feature conversion: marker
  if (feature.kind === 'marker') {
    const coords = Array.isArray(feature.geometry?.coordinates)
      ? (feature.geometry.coordinates as number[])
      : [100, 100];
    const x = coords[0] ?? 100;
    const y = coords[1] ?? 100;
    return {
      id: feature.id,
      mapId: feature.mapId,
      layerId: feature.layerId || defaultLayerId,
      type: 'marker',
      transform: {
        x,
        y,
        width: 36,
        height: 36,
        rotation: 0,
      },
      style: (feature.style || {}) as Record<string, unknown>,
      data: {
        icon: (props.icon as string) || 'pin',
        label: (props.label as string) || (props.name as string) || '',
      },
      entityId: feature.entityId ?? undefined,
      categoryId: (props.categoryId as string) || undefined,
      visible: true,
      locked: false,
      zIndex: 10,
    };
  }

  // Legacy feature conversion: polygon
  if (feature.kind === 'polygon') {
    const rawCoords = feature.geometry?.coordinates;
    let ring: Array<[number, number]> = [];
    if (Array.isArray(rawCoords) && Array.isArray(rawCoords[0])) {
      if (Array.isArray(rawCoords[0][0])) {
        ring = rawCoords[0] as Array<[number, number]>;
      } else {
        ring = rawCoords as unknown as Array<[number, number]>;
      }
    }
    const points = ring.map(([px, py]) => ({ x: Number(px) || 0, y: Number(py) || 0 }));
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    for (const p of points) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
    if (!Number.isFinite(minX)) {
      minX = 100;
      maxX = 300;
      minY = 100;
      maxY = 250;
    }

    return {
      id: feature.id,
      mapId: feature.mapId,
      layerId: feature.layerId || defaultLayerId,
      type: 'region',
      transform: {
        x: minX,
        y: minY,
        width: Math.max(10, maxX - minX),
        height: Math.max(10, maxY - minY),
        rotation: 0,
      },
      style: {
        fillColor: (props.fill as string) || '#3b82f6',
        fillOpacity: (props.fillOpacity as number) ?? 0.35,
        strokeColor: (props.stroke as string) || '#1d4ed8',
        strokeWidth: (props.strokeWidth as number) ?? 2,
        strokeStyle: 'solid',
        ...(feature.style || {}),
      },
      data: {
        name: (props.name as string) || '区域',
        category: (props.category as 'faction' | 'terrain' | 'climate' | 'danger' | 'custom') || 'custom',
        points: points.length >= 3 ? points : [
          { x: minX, y: minY },
          { x: maxX, y: minY },
          { x: maxX, y: maxY },
          { x: minX, y: maxY },
        ],
        closed: true,
      },
      entityId: feature.entityId ?? undefined,
      categoryId: (props.categoryId as string) || undefined,
      visible: true,
      locked: false,
      zIndex: 5,
    };
  }

  // Fallback
  return {
    id: feature.id,
    mapId: feature.mapId,
    layerId: feature.layerId || defaultLayerId,
    type: feature.kind === 'polyline' ? 'path' : 'text',
    transform: { x: 100, y: 100, width: 120, height: 40, rotation: 0 },
    style: (feature.style || {}) as Record<string, unknown>,
    data: props,
    entityId: feature.entityId ?? undefined,
    visible: true,
    locked: false,
    zIndex: 1,
  };
}

export function elementToFeature(element: MapElement): {
  id?: string | undefined;
  kind: 'marker' | 'polygon' | 'polyline' | 'label';
  geometry: { type: string; coordinates: unknown };
  properties: Record<string, unknown>;
  layerId?: string | undefined;
  entityId?: string | undefined;
} {
  const properties: Record<string, unknown> = {
    type: element.type,
    transform: element.transform,
    style: element.style,
    data: element.data,
    categoryId: element.categoryId,
    visible: element.visible,
    locked: element.locked,
    zIndex: element.zIndex,
  };

  const isValidUuid = (val?: string) => typeof val === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val);

  const baseProps = {
    ...(isValidUuid(element.id) ? { id: element.id } : {}),
    properties,
    ...(isValidUuid(element.layerId) && element.layerId !== 'default-layer' && element.layerId !== 'default' ? { layerId: element.layerId } : {}),
    ...(isValidUuid(element.entityId) ? { entityId: element.entityId } : {}),
  };

  if (element.type === 'marker') {
    return {
      ...baseProps,
      kind: 'marker',
      geometry: {
        type: 'Point',
        coordinates: [element.transform.x, element.transform.y],
      },
    };
  }

  if (element.type === 'region') {
    const rawPoints = (element.data.points as Array<{ x: number; y: number }>) || [];
    let coords: Array<[number, number]> = rawPoints.map(p => [p.x, p.y]);
    if (coords.length < 3) {
      const { x, y, width = 100, height = 100 } = element.transform;
      coords = [[x, y], [x + width, y], [x + width, y + height], [x, y + height]];
    }
    const ring = [...coords];
    const first = ring[0] ?? [0, 0];
    const last = ring[ring.length - 1] ?? [0, 0];
    if (ring.length > 0 && (first[0] !== last[0] || first[1] !== last[1])) {
      ring.push([first[0], first[1]]);
    }
    while (ring.length < 4) {
      ring.push([first[0], first[1]]);
    }
    return {
      ...baseProps,
      kind: 'polygon',
      geometry: {
        type: 'Polygon',
        coordinates: [ring],
      },
    };
  }

  if (element.type === 'path') {
    const rawPoints = (element.data.points as Array<{ x: number; y: number }>) || [];
    let coords: Array<[number, number]> = rawPoints.map(p => [p.x, p.y]);
    if (coords.length < 2) {
      const { x, y, width = 100, height = 50 } = element.transform;
      coords = [[x, y], [x + width, y + height]];
    }
    return {
      ...baseProps,
      kind: 'polyline',
      geometry: {
        type: 'LineString',
        coordinates: coords,
      },
    };
  }

  // For tile, shape, text, image -> GeoJSON Polygon bounding box
  const { x, y, width = 60, height = 60 } = element.transform;
  const ring: Array<[number, number]> = [
    [x, y],
    [x + width, y],
    [x + width, y + height],
    [x, y + height],
    [x, y],
  ];
  return {
    ...baseProps,
    kind: 'polygon',
    geometry: {
      type: 'Polygon',
      coordinates: [ring],
    },
  };
}
