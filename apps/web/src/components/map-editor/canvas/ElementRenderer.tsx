'use client';

import React from 'react';
import {
  Group,
  Rect,
  Circle,
  Line,
  Text,
  RegularPolygon,
  Star,
  Arrow,
  Shape,
  Path,
  Image as KonvaImage,
} from 'react-konva';
import type Konva from 'konva';
import type { MapElement, RegionData, RegionHalo, TileData } from '../../../lib/types';
import { getHexFlatCorners, getHexPointyCorners } from '../utils/hex';
import { getOctagonCorners, getSquareGapCorners } from '../utils/octagon';

// 统一标准 24×24 视口矢量路径定义，确保所有平台下地标图章 sub-pixel 绝对光学居中
const TOKEN_SVG_PATHS: Record<string, string> = {
  // 港口码头 - 船锚 (Anchor)
  '⚓': 'M12 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6zm0 6v14M5 12H2a10 10 0 0 0 20 0h-3',
  // 主城要塞 - 城堡要塞 (Castle / Fortress)
  '🏰': 'M22 20v-9H2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2z M18 11V4H6v7 M15 22v-4a3 3 0 0 0-6 0v4 M22 11V9 M2 11V9 M6 4V2 M10 4V2 M14 4V2 M18 4V2',
  // 营地驿站 - 帐篷 (Tent)
  '⛺': 'M19 21 12 4 5 21 M12 4v17 M2 21h20 M8.5 16.5 12 11l3.5 5.5',
  // 古代战场 - 双剑 (Swords)
  '⚔️': 'M14.5 17.5 3 6V3h3l11.5 11.5 M13 19l6-6 M16 16l4 4 M19 21l2-2 M9.5 6.5 21 18v3h-3L6.5 9.5 M11 5l-6 6 M8 8l-4-4 M5 3 3 5',
  // 高峰隘口 - 群山 (Mountain)
  '🏔': 'm8 3 4 8 5-5 5 15H2L8 3z M4.14 15.08 8 10l2.5 3.5 M14.5 10.5 17 7l3.2 4.8',
  // 隐秘树海 - 松树 (Tree)
  '🌲': 'm12 2 6 7h-3l5 7h-5v4h-6v-4H4l5-7H6l6-7z',
  // 远古遗迹 - 神殿柱廊 (Ruins / Landmark)
  '🏛': 'M2 21h20 M6 18V10 M10 18V10 M14 18V10 M18 18V10 M12 2 2 7h20L12 2z M3 18h18',
  // 资源矿区 - 宝石水晶 (Diamond)
  '💎': 'M6 3h12l4 6-10 12L2 9l4-6z M11 3 8 9l4 11 4-11-3-6 M2 9h20',
  // 危险禁地 - 骷髅头 (Skull)
  '💀': 'M9 22v-2 M15 22v-2 M9 18h6 M12 2a8 8 0 0 0-8 8c0 3.3 2 6.1 5 7.4V20h6v-2.6c3-1.3 5-4.1 5-7.4a8 8 0 0 0-8-8z M9 12a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z M15 12a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z',
  // 圣所神殿 - 鸟居牌坊 (Shrine)
  '⛩': 'M2 4c5-1 15-1 20 0 M4 7.5h16 M7 7.5V21 M17 7.5V21 M7 11.5h10',
  // 默认图钉 (Pin)
  'pin': 'M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z',
  '📍': 'M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z',
};

interface ElementRendererProps {
  element: MapElement;
  isSelected: boolean;
  isEditingVertices?: boolean | undefined;
  onSelect: (e: Konva.KonvaEventObject<MouseEvent>, element: MapElement) => void;
  onDragEnd: (e: Konva.KonvaEventObject<DragEvent>, element: MapElement) => void;
  onVertexDragEnd?: ((element: MapElement, pointIndex: number, newPos: { x: number; y: number }) => void) | undefined;
  onAddVertex?: ((element: MapElement, insertIndex: number, newPoint: { x: number; y: number }) => void) | undefined;
  onDeleteVertex?: ((element: MapElement, deleteIndex: number) => void) | undefined;
  onOpenEntityDetail?: ((entityId: string) => void) | undefined;
  isDraggable?: boolean | undefined;
}

export const ElementRenderer: React.FC<ElementRendererProps> = ({
  element,
  isSelected,
  isEditingVertices = false,
  onSelect,
  onDragEnd,
  onVertexDragEnd,
  onAddVertex,
  onDeleteVertex,
  onOpenEntityDetail,
  isDraggable = true,
}) => {
  const { id, type, transform, style, data, locked, visible } = element;
  if (!visible) return null;

  const strokeDash: number[] | undefined = style.strokeStyle === 'dashed'
    ? [6, 4]
    : style.strokeStyle === 'dotted'
    ? [2, 3]
    : undefined;

  const handleClick = (e: Konva.KonvaEventObject<MouseEvent>) => {
    onSelect(e, element);
  };

  const handleDblClick = (e: Konva.KonvaEventObject<MouseEvent>) => {
    if (element.entityId && onOpenEntityDetail) {
      e.cancelBubble = true;
      onOpenEntityDetail(element.entityId);
    }
  };

  const handleDragEnd = (e: Konva.KonvaEventObject<DragEvent>) => {
    onDragEnd(e, element);
  };

  // 1. TILE
  if (type === 'tile') {
    const tileData = data as unknown as TileData;
    const shapeType = (tileData?.shape as string) || 'hexagon';
    const fillColor = (style.fillColor as string) || (tileData?.fill?.type === 'color' ? tileData.fill.color : '#386641');
    const strokeColor = (style.strokeColor as string) || '#284d30';
    const strokeWidth = (style.strokeWidth as number) ?? 1;
    const opacity = (style.fillOpacity as number) ?? 1;

    return (
      <Group
        id={id}
        x={transform.x}
        y={transform.y}
        rotation={transform.rotation ?? 0}
        draggable={isDraggable && !locked}
        listening={isDraggable}
        onClick={handleClick}
        onDblClick={handleDblClick}
        onDragEnd={handleDragEnd}
      >
        {shapeType === 'hexagon' ? (
          <Shape
            sceneFunc={(context, shape) => {
              const hexType = (data.hexType as string) || 'hex-flat';
              const radius = hexType === 'hex-pointy'
                ? Math.max(10, (transform.height ?? 60) / 2)
                : Math.max(10, (transform.width ?? 60) / 2);
              const corners = hexType === 'hex-pointy'
                ? getHexPointyCorners(0, 0, radius)
                : getHexFlatCorners(0, 0, radius);

              context.beginPath();
              context.moveTo(corners[0]!.x, corners[0]!.y);
              for (let i = 1; i < corners.length; i++) {
                context.lineTo(corners[i]!.x, corners[i]!.y);
              }
              context.closePath();
              context.fillStrokeShape(shape);
            }}
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            opacity={opacity}
            {...(strokeDash ? { dash: strokeDash } : {})}
          />
        ) : shapeType === 'square' ? (
          <Rect
            x={-(transform.width ?? 50) / 2}
            y={-(transform.height ?? 50) / 2}
            width={transform.width ?? 50}
            height={transform.height ?? 50}
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            opacity={opacity}
            {...(strokeDash ? { dash: strokeDash } : {})}
          />
        ) : shapeType === 'circle' ? (
          <Circle
            radius={Math.max(5, (transform.width ?? 50) / 2)}
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            opacity={opacity}
            {...(strokeDash ? { dash: strokeDash } : {})}
          />
        ) : shapeType === 'triangle' ? (
          <Shape
            sceneFunc={(context, shape) => {
              const w = transform.width ?? 50;
              const h = transform.height ?? ((Math.sqrt(3) / 2) * w);
              const halfW = w / 2;
              context.beginPath();
              context.moveTo(0, -h / 2);
              context.lineTo(halfW, h / 2);
              context.lineTo(-halfW, h / 2);
              context.closePath();
              context.fillStrokeShape(shape);
            }}
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            opacity={opacity}
            {...(strokeDash ? { dash: strokeDash } : {})}
          />
        ) : shapeType === 'octagon' ? (
          <Shape
            sceneFunc={(context, shape) => {
              const radius = Math.max(10, (transform.width ?? 50) / 2);
              const corners = getOctagonCorners(0, 0, radius);
              context.beginPath();
              context.moveTo(corners[0]!.x, corners[0]!.y);
              for (let i = 1; i < corners.length; i++) {
                context.lineTo(corners[i]!.x, corners[i]!.y);
              }
              context.closePath();
              context.fillStrokeShape(shape);
            }}
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            opacity={opacity}
            {...(strokeDash ? { dash: strokeDash } : {})}
          />
        ) : shapeType === 'octagon_gap' || (data as any)?.isOctagonGap ? (
          <Shape
            sceneFunc={(context, shape) => {
              const radius = Math.max(10, (transform.width ?? 50) / 2);
              const corners = getSquareGapCorners(0, 0, radius);
              context.beginPath();
              context.moveTo(corners[0]!.x, corners[0]!.y);
              for (let i = 1; i < corners.length; i++) {
                context.lineTo(corners[i]!.x, corners[i]!.y);
              }
              context.closePath();
              context.fillStrokeShape(shape);
            }}
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            opacity={opacity}
            {...(strokeDash ? { dash: strokeDash } : {})}
          />
        ) : (
          <RegularPolygon
            sides={tileData?.sides ?? 6}
            radius={Math.max(10, (transform.width ?? 50) / 2)}
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            opacity={opacity}
            {...(strokeDash ? { dash: strokeDash } : {})}
          />
        )}

        {tileData?.label && (
          <Text
            text={tileData.label}
            fontSize={11}
            fill="#ffffff"
            align="center"
            offsetX={30}
            offsetY={6}
            width={60}
            shadowColor="#000000"
            shadowBlur={2}
          />
        )}
      </Group>
    );
  }

  // 2. REGION (Tile-based Territory or Polygon with Vertex Support & Halo)
  if (type === 'region') {
    const regionData = data as unknown as RegionData;
    const tiles = regionData?.tiles;
    const points = regionData?.points || [];
    const flattenedPoints = points.flatMap(p => [p.x - transform.x, p.y - transform.y]);
    const fillColor = (style.fillColor as string) || '#3b82f6';
    const fillOpacity = (style.fillOpacity as number) ?? 0.35;
    const strokeColor = (style.strokeColor as string) || '#1d4ed8';
    const strokeWidth = (style.strokeWidth as number) ?? 2;
    const halo = (style.halo || regionData?.halo) as RegionHalo | undefined;

    const hasTiles = Array.isArray(tiles) && tiles.length > 0;

    return (
      <Group
        id={id}
        x={transform.x}
        y={transform.y}
        rotation={transform.rotation ?? 0}
        draggable={isDraggable && !locked && !isEditingVertices}
        onClick={handleClick}
        onDblClick={handleDblClick}
        onDragEnd={handleDragEnd}
      >
        {hasTiles ? (
          <>
            {tiles.map((tile, idx) => {
              const tileRelX = tile.worldX !== undefined ? tile.worldX - transform.x : tile.x;
              const tileRelY = tile.worldY !== undefined ? tile.worldY - transform.y : tile.y;
              const tileW = tile.width || 60;
              const tileH = tile.height || 60;
              const shapeType = tile.shape || 'hexagon';
              const hexType = tile.hexType || 'hex-flat';

              if (shapeType === 'hexagon') {
                const radius = hexType === 'hex-pointy' ? Math.max(10, tileH / 2) : Math.max(10, tileW / 2);
                const corners = hexType === 'hex-pointy'
                  ? getHexPointyCorners(tileRelX, tileRelY, radius)
                  : getHexFlatCorners(tileRelX, tileRelY, radius);

                return (
                  <Group key={tile.id || `tile-${idx}`}>
                    {halo?.enabled && (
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
                        stroke={halo.color || strokeColor}
                        strokeWidth={(halo.width || 10) + strokeWidth}
                        opacity={halo.opacity ?? 0.5}
                        shadowColor={halo.color || strokeColor}
                        shadowBlur={halo.blur || 12}
                        shadowOpacity={halo.opacity ?? 0.6}
                      />
                    )}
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
                      fill={fillColor}
                      opacity={fillOpacity}
                      stroke={strokeColor}
                      strokeWidth={strokeWidth}
                      {...(strokeDash ? { dash: strokeDash } : {})}
                    />
                  </Group>
                );
              } else if (shapeType === 'square') {
                return (
                  <Group key={tile.id || `tile-${idx}`}>
                    {halo?.enabled && (
                      <Rect
                        x={tileRelX - tileW / 2}
                        y={tileRelY - tileH / 2}
                        width={tileW}
                        height={tileH}
                        stroke={halo.color || strokeColor}
                        strokeWidth={(halo.width || 10) + strokeWidth}
                        opacity={halo.opacity ?? 0.5}
                        shadowColor={halo.color || strokeColor}
                        shadowBlur={halo.blur || 12}
                        shadowOpacity={halo.opacity ?? 0.6}
                      />
                    )}
                    <Rect
                      x={tileRelX - tileW / 2}
                      y={tileRelY - tileH / 2}
                      width={tileW}
                      height={tileH}
                      fill={fillColor}
                      opacity={fillOpacity}
                      stroke={strokeColor}
                      strokeWidth={strokeWidth}
                      {...(strokeDash ? { dash: strokeDash } : {})}
                    />
                  </Group>
                );
              } else {
                return (
                  <Group key={tile.id || `tile-${idx}`}>
                    <Circle
                      x={tileRelX}
                      y={tileRelY}
                      radius={Math.max(10, tileW / 2)}
                      fill={fillColor}
                      opacity={fillOpacity}
                      stroke={strokeColor}
                      strokeWidth={strokeWidth}
                      {...(strokeDash ? { dash: strokeDash } : {})}
                    />
                  </Group>
                );
              }
            })}

            {/* Region / Territory Name Centroid Label */}
            {regionData?.name && (() => {
              const sumX = tiles.reduce((acc, t) => acc + (t.worldX !== undefined ? t.worldX - transform.x : t.x), 0);
              const sumY = tiles.reduce((acc, t) => acc + (t.worldY !== undefined ? t.worldY - transform.y : t.y), 0);
              const labelX = sumX / tiles.length - (regionData.name.length * 6);
              const labelY = sumY / tiles.length - 8;
              return (
                <Text
                  text={regionData.name}
                  x={labelX}
                  y={labelY}
                  fontSize={14}
                  fontStyle="bold"
                  fill="#ffffff"
                  shadowColor="#000000"
                  shadowBlur={6}
                  shadowOpacity={0.9}
                  listening={false}
                />
              );
            })()}
          </>
        ) : (
          <>
            {/* Fallback Legacy Polygon Mode */}
            {halo?.enabled && (
              <Line
                points={flattenedPoints}
                closed={regionData?.closed ?? true}
                stroke={halo.color || strokeColor}
                strokeWidth={halo.width || 12}
                opacity={halo.opacity ?? 0.5}
                shadowColor={halo.color || strokeColor}
                shadowBlur={halo.blur || 14}
                shadowOpacity={halo.opacity ?? 0.6}
                lineCap="round"
                lineJoin="round"
              />
            )}

            <Line
              points={flattenedPoints}
              closed={regionData?.closed ?? true}
              fill={fillColor}
              opacity={fillOpacity}
              stroke={strokeColor}
              strokeWidth={strokeWidth}
              {...(strokeDash ? { dash: strokeDash } : {})}
              lineCap="round"
              lineJoin="round"
            />

            {regionData?.name && (
              <Text
                text={regionData.name}
                x={10}
                y={10}
                fontSize={13}
                fontStyle="bold"
                fill="#ffffff"
                shadowColor="#000000"
                shadowBlur={4}
              />
            )}

            {/* Vertex Handles in Edit Mode */}
            {isSelected && isEditingVertices && (
              <Group>
                {points.map((p, idx) => {
                  const vx = p.x - transform.x;
                  const vy = p.y - transform.y;
                  return (
                    <Circle
                      key={`handle-${idx}`}
                      x={vx}
                      y={vy}
                      radius={6}
                      fill="#ffffff"
                      stroke="#3b82f6"
                      strokeWidth={2}
                      draggable
                      shadowColor="#000000"
                      shadowBlur={4}
                      shadowOpacity={0.6}
                      onDragEnd={(e) => {
                        e.cancelBubble = true;
                        const worldX = Math.round(transform.x + e.target.x());
                        const worldY = Math.round(transform.y + e.target.y());
                        onVertexDragEnd?.(element, idx, { x: worldX, y: worldY });
                      }}
                      onDblClick={(e) => {
                        e.cancelBubble = true;
                        if (points.length > 3) {
                          onDeleteVertex?.(element, idx);
                        }
                      }}
                    />
                  );
                })}

                {/* Midpoint Insertion Handles */}
                {points.map((p, idx) => {
                  const nextP = points[(idx + 1) % points.length]!;
                  const midX = (p.x + nextP.x) / 2 - transform.x;
                  const midY = (p.y + nextP.y) / 2 - transform.y;
                  return (
                    <Circle
                      key={`mid-${idx}`}
                      x={midX}
                      y={midY}
                      radius={4}
                      fill="#3b82f6"
                      opacity={0.8}
                      stroke="#ffffff"
                      strokeWidth={1}
                      onClick={(e) => {
                        e.cancelBubble = true;
                        const newPoint = {
                          x: Math.round((p.x + nextP.x) / 2),
                          y: Math.round((p.y + nextP.y) / 2),
                        };
                        onAddVertex?.(element, idx + 1, newPoint);
                      }}
                    />
                  );
                })}
              </Group>
            )}
          </>
        )}
      </Group>
    );
  }

  // 3. PATH
  if (type === 'path') {
    const rawPoints = (data.points as Array<{ x: number; y: number }>) || [];
    const flattened = rawPoints.flatMap(p => [p.x - transform.x, p.y - transform.y]);
    const strokeColor = (style.strokeColor as string) || '#e53e3e';
    const strokeWidth = (style.strokeWidth as number) ?? 3;
    const hasArrow = Boolean(style.arrow || style.arrowStart || style.arrowEnd);
    const tension = style.curve ? (Number(style.tension) || 0.35) : 0;

    return (
      <Group
        id={id}
        x={transform.x}
        y={transform.y}
        rotation={transform.rotation ?? 0}
        draggable={isDraggable && !locked && !isEditingVertices}
        onClick={handleClick}
        onDblClick={handleDblClick}
        onDragEnd={handleDragEnd}
      >
        {hasArrow ? (
          <Arrow
            points={flattened}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            fill={strokeColor}
            pointerLength={12}
            pointerWidth={10}
            pointerAtBeginning={Boolean(style.arrowStart)}
            pointerAtEnding={Boolean(style.arrowEnd ?? style.arrow ?? true)}
            {...(strokeDash ? { dash: strokeDash } : {})}
            tension={tension}
            lineCap="round"
            lineJoin="round"
          />
        ) : (
          <Line
            points={flattened}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            {...(strokeDash ? { dash: strokeDash } : {})}
            tension={tension}
            lineCap="round"
            lineJoin="round"
          />
        )}

        {/* Vertex Handles for Path in Edit Mode */}
        {isSelected && isEditingVertices && (
          <Group>
            {rawPoints.map((p, idx) => {
              const vx = p.x - transform.x;
              const vy = p.y - transform.y;
              return (
                <Circle
                  key={`path-handle-${idx}`}
                  x={vx}
                  y={vy}
                  radius={6}
                  fill="#ffffff"
                  stroke="#e53e3e"
                  strokeWidth={2}
                  draggable
                  shadowColor="#000000"
                  shadowBlur={4}
                  shadowOpacity={0.6}
                  onDragEnd={(e) => {
                    e.cancelBubble = true;
                    const worldX = Math.round(transform.x + e.target.x());
                    const worldY = Math.round(transform.y + e.target.y());
                    onVertexDragEnd?.(element, idx, { x: worldX, y: worldY });
                  }}
                  onDblClick={(e) => {
                    e.cancelBubble = true;
                    if (rawPoints.length > 2) {
                      onDeleteVertex?.(element, idx);
                    }
                  }}
                />
              );
            })}

            {/* Midpoints on Path */}
            {rawPoints.slice(0, -1).map((p, idx) => {
              const nextP = rawPoints[idx + 1]!;
              const midX = (p.x + nextP.x) / 2 - transform.x;
              const midY = (p.y + nextP.y) / 2 - transform.y;
              return (
                <Circle
                  key={`path-mid-${idx}`}
                  x={midX}
                  y={midY}
                  radius={4}
                  fill="#e53e3e"
                  opacity={0.8}
                  stroke="#ffffff"
                  strokeWidth={1}
                  onClick={(e) => {
                    e.cancelBubble = true;
                    const newPoint = {
                      x: Math.round((p.x + nextP.x) / 2),
                      y: Math.round((p.y + nextP.y) / 2),
                    };
                    onAddVertex?.(element, idx + 1, newPoint);
                  }}
                />
              );
            })}
          </Group>
        )}
      </Group>
    );
  }

  // 4. MARKER (地标图章：渲染高辨识度 Emoji 图章与高对比度标签胶囊)
  if (type === 'marker') {
    const markerColor = (style.fillColor as string) || (data.color as string) || '#d97706';
    const label = (data.label as string) || '';
    const icon = (data.icon as string) || '📍';
    const isIconEmoji = Boolean(icon && icon !== 'pin');

    return (
      <Group
        id={id}
        x={transform.x}
        y={transform.y}
        rotation={transform.rotation ?? 0}
        draggable={isDraggable && !locked}
        listening={isDraggable}
        onClick={handleClick}
        onDblClick={handleDblClick}
        onDragEnd={handleDragEnd}
      >
        {/* Selection Glow */}
        {isSelected && (
          <Circle
            radius={22}
            stroke="#fbbf24"
            strokeWidth={2}
            dash={[4, 3]}
            shadowColor="#fbbf24"
            shadowBlur={8}
            shadowOpacity={0.8}
          />
        )}

        {/* Pulse / Base Halo */}
        <Circle
          radius={17}
          fill={markerColor}
          opacity={0.22}
        />

        {/* Base Plate Disc */}
        <Circle
          radius={14}
          fill="rgba(18, 22, 34, 0.96)"
          stroke={markerColor}
          strokeWidth={1.5}
          shadowColor="#000000"
          shadowBlur={6}
          shadowOpacity={0.6}
        />

        {/* Stamp Icon: 优先采用标准 24x24 视口矢量路径 sub-pixel 绝对居中 */}
        {(() => {
          const svgPath = TOKEN_SVG_PATHS[icon];
          if (svgPath) {
            const scale = 0.68; // 24 * 0.68 ≈ 16.3px，在半径 14 (直径 28) 的黑底圆盘中完全绝对居中
            return (
              <Path
                data={svgPath}
                x={-12 * scale}
                y={-12 * scale}
                scaleX={scale}
                scaleY={scale}
                stroke="#ffffff"
                strokeWidth={2}
                lineCap="round"
                lineJoin="round"
                listening={false}
              />
            );
          }

          if (isIconEmoji) {
            return (
              <Text
                text={icon}
                x={-14}
                y={-14}
                width={28}
                height={28}
                align="center"
                verticalAlign="middle"
                fontSize={14}
                fill="#ffffff"
                listening={false}
              />
            );
          }

          return (
            <Circle
              radius={5}
              fill={markerColor}
              stroke="#ffffff"
              strokeWidth={1.5}
            />
          );
        })()}

        {/* Entity binding dot */}
        {element.entityId && (
          <Circle
            x={10}
            y={-10}
            radius={4}
            fill="#8b5cf6"
            stroke="#ffffff"
            strokeWidth={1}
          />
        )}

        {/* High-contrast Badge Label Pill */}
        {label && (() => {
          const pillWidth = Math.max(48, label.length * 12 + 16);
          return (
            <Group y={18}>
              <Rect
                x={-pillWidth / 2}
                y={0}
                width={pillWidth}
                height={20}
                fill="rgba(15, 23, 42, 0.92)"
                stroke="rgba(255, 255, 255, 0.25)"
                strokeWidth={1}
                cornerRadius={4}
                shadowColor="#000000"
                shadowBlur={4}
                shadowOpacity={0.5}
              />
              <Text
                text={label}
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
          );
        })()}
      </Group>
    );
  }

  // 5. TEXT
  if (type === 'text') {
    const textContent = (data.text as string) || '文本';
    const fontSize = (style.fontSize as number) || 16;
    const fontFamily = (style.fontFamily as string) || 'system-ui, sans-serif';
    const textColor = (style.fillColor as string) || '#f7fafc';
    const fontWeight = (style.fontWeight as string) || 'normal';

    return (
      <Group
        id={id}
        x={transform.x}
        y={transform.y}
        rotation={transform.rotation ?? 0}
        draggable={isDraggable && !locked}
        onClick={handleClick}
        onDblClick={handleDblClick}
        onDragEnd={handleDragEnd}
      >
        <Text
          text={textContent}
          fontSize={fontSize}
          fontFamily={fontFamily}
          fontStyle={fontWeight}
          fill={textColor}
          {...(style.strokeColor ? { stroke: style.strokeColor as string } : {})}
          {...(style.strokeWidth ? { strokeWidth: Number(style.strokeWidth) } : {})}
          shadowColor="#000000"
          shadowBlur={style.shadow ? 4 : 0}
          align={(style.align as string) || 'left'}
        />
      </Group>
    );
  }

  // 6. SHAPE
  if (type === 'shape') {
    const shapeType = (data.shapeType as string) || 'rect';
    const fillColor = (style.fillColor as string) || '#4299e1';
    const strokeColor = (style.strokeColor as string) || '#2b6cb0';
    const strokeWidth = (style.strokeWidth as number) ?? 2;
    const width = transform.width ?? 80;
    const height = transform.height ?? 80;

    return (
      <Group
        id={id}
        x={transform.x}
        y={transform.y}
        rotation={transform.rotation ?? 0}
        draggable={isDraggable && !locked}
        onClick={handleClick}
        onDblClick={handleDblClick}
        onDragEnd={handleDragEnd}
      >
        {shapeType === 'circle' ? (
          <Circle
            radius={Math.max(5, width / 2)}
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            {...(strokeDash ? { dash: strokeDash } : {})}
          />
        ) : shapeType === 'star' ? (
          <Star
            numPoints={5}
            innerRadius={width / 4}
            outerRadius={width / 2}
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            {...(strokeDash ? { dash: strokeDash } : {})}
          />
        ) : shapeType === 'triangle' ? (
          <RegularPolygon
            sides={3}
            radius={width / 2}
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            {...(strokeDash ? { dash: strokeDash } : {})}
          />
        ) : shapeType === 'octagon' ? (
          <Shape
            sceneFunc={(context, shape) => {
              const radius = Math.max(5, width / 2);
              const corners = getOctagonCorners(0, 0, radius);
              context.beginPath();
              context.moveTo(corners[0]!.x, corners[0]!.y);
              for (let i = 1; i < corners.length; i++) {
                context.lineTo(corners[i]!.x, corners[i]!.y);
              }
              context.closePath();
              context.fillStrokeShape(shape);
            }}
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            {...(strokeDash ? { dash: strokeDash } : {})}
          />
        ) : (
          <Rect
            x={-width / 2}
            y={-height / 2}
            width={width}
            height={height}
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            {...(strokeDash ? { dash: strokeDash } : {})}
            cornerRadius={Number(style.cornerRadius) || 0}
          />
        )}
      </Group>
    );
  }

const KonvaImageElement: React.FC<{
  imageUrl: string;
  width: number;
  height: number;
  opacity?: number;
}> = ({ imageUrl, width, height, opacity = 1 }) => {
  const [image, setImage] = React.useState<HTMLImageElement | null>(null);

  React.useEffect(() => {
    if (!imageUrl) return;
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.src = imageUrl;
    img.onload = () => setImage(img);
  }, [imageUrl]);

  if (!image) {
    return (
      <Group>
        <Rect
          x={-width / 2}
          y={-height / 2}
          width={width}
          height={height}
          fill="#2d3748"
          stroke="#4a5568"
          strokeWidth={1}
        />
        <Text
          x={-width / 2}
          y={-10}
          width={width}
          align="center"
          text="[载入中...]"
          fill="#a0aec0"
          fontSize={12}
        />
      </Group>
    );
  }

  return (
    <KonvaImage
      image={image}
      x={-width / 2}
      y={-height / 2}
      width={width}
      height={height}
      opacity={opacity}
    />
  );
};

  // 7. IMAGE
  if (type === 'image') {
    const width = transform.width ?? 120;
    const height = transform.height ?? 120;
    const imageUrl = (data.imageUrl as string) || (style.imageUrl as string) || '';
    const opacity = (style.fillOpacity as number) ?? (style.opacity as number) ?? 1;

    return (
      <Group
        id={id}
        x={transform.x}
        y={transform.y}
        rotation={transform.rotation ?? 0}
        draggable={isDraggable && !locked}
        onClick={handleClick}
        onDblClick={handleDblClick}
        onDragEnd={handleDragEnd}
      >
        {imageUrl ? (
          <KonvaImageElement
            imageUrl={imageUrl}
            width={width}
            height={height}
            opacity={opacity}
          />
        ) : (
          <>
            <Rect
              x={-width / 2}
              y={-height / 2}
              width={width}
              height={height}
              fill="#2d3748"
              stroke="#4a5568"
              strokeWidth={1}
            />
            <Text
              x={-width / 2}
              y={-10}
              width={width}
              align="center"
              text="[图片]"
              fill="#a0aec0"
              fontSize={12}
            />
          </>
        )}
      </Group>
    );
  }

  return null;
};
