'use client';

import React, { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import type { World, WorldMap, MapLayer, MapElement, Entity, MapSettings } from '../../lib/types';
import { Button } from '../ui/Button';
import { api } from '../../lib/api';
import { IconMap, IconPlus, IconQuill } from '../ui/Icons';
import { AiAssistantModal } from '../common/AiAssistantModal';
import { CreateMapModal } from '../map-editor/dialogs/CreateMapModal';
import { buildMapFeaturePrompt } from '../../lib/promptCompiler';
import { extractJsonFromText } from '../../lib/jsonExtractor';

const MapEditor = dynamic(
  () => import('../map-editor/MapEditor').then((m) => m.MapEditor),
  {
    ssr: false,
    loading: () => (
      <div className="flex items-center justify-center h-[750px] text-neutral-400 bg-neutral-950 rounded-xl border border-neutral-800">
        <div className="text-center space-y-2">
          <div className="text-2xl animate-spin inline-block">🧭</div>
          <div>正在装载地图画布...</div>
        </div>
      </div>
    ),
  }
);

interface MapWorkspaceProps {
  world?: World | undefined;
  worldId: string;
  maps: WorldMap[];
  mapLayers: Record<string, MapLayer[]>;
  entities: Entity[];
  onCreateMap: (data: {
    name: string;
    width: number;
    height: number;
    file: File | null;
    backgroundColor?: string | undefined;
    gridType?: string | undefined;
  }) => Promise<WorldMap | void>;
  onDeleteMap?: ((mapId: string) => Promise<void>) | undefined;
  onCreateLayer: (mapId: string, data: { name: string; kind: 'base' | 'overlay' | 'annotation'; opacity: number }) => Promise<MapLayer | void>;
  onToggleLayerVisible: (layer: MapLayer) => Promise<void>;
  onCreateFeature: (mapId: string, data: { kind: 'marker' | 'polygon'; layerId?: string; entityId?: string; geometry: { type: string; coordinates: number[] | number[][][] } }) => Promise<void>;
  onDeleteFeature?: (mapId: string, featureId: string) => Promise<void>;
  onSelectEntity?: (entityId: string) => void;
  cursorTick?: string | undefined;
  disabled?: boolean | undefined;
}

export function MapWorkspace({
  world,
  worldId,
  maps,
  mapLayers,
  entities,
  onCreateMap,
  onDeleteMap,
  onCreateLayer,
  onToggleLayerVisible,
  onCreateFeature,
  onDeleteFeature,
  onSelectEntity,
  cursorTick,
  disabled,
}: MapWorkspaceProps) {
  const [selectedMapId, setSelectedMapId] = useState<string>(maps[0]?.id ?? '');
  const [elements, setElements] = useState<MapElement[]>([]);
  const [loadedMapId, setLoadedMapId] = useState<string | null>(maps[0]?.id ?? null);
  const [loading, setLoading] = useState(false);

  // Modals
  const [createMapOpen, setCreateMapOpen] = useState(false);
  const [aiFeatureOpen, setAiFeatureOpen] = useState(false);

  // Sync selectedMapId if maps list changes
  useEffect(() => {
    if (maps.length > 0 && (!selectedMapId || !maps.some((m) => m.id === selectedMapId))) {
      setSelectedMapId(maps[0]!.id);
      setLoadedMapId(null);
    }
  }, [maps, selectedMapId]);

  // Load elements for active map
  useEffect(() => {
    if (selectedMapId) {
      setLoading(true);
      let cancelled = false;
      api
        .listMapElements(worldId, selectedMapId)
        .then((data) => {
          if (!cancelled) {
            setElements(data);
            setLoadedMapId(selectedMapId);
          }
        })
        .catch((err) => {
          if (!cancelled) {
            console.error('Failed to load map elements:', err);
            setElements([]);
            setLoadedMapId(selectedMapId);
          }
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
      return () => {
        cancelled = true;
      };
    } else {
      setElements([]);
      setLoadedMapId(null);
    }
  }, [worldId, selectedMapId]);

  const activeMap = maps.find((m) => m.id === selectedMapId);
  const layers = selectedMapId ? mapLayers[selectedMapId] || [] : [];

  const handleSaveElements = async (targetMapId: string, newElements: MapElement[]) => {
    if (!targetMapId) return;
    try {
      const currentWorld = await api.getWorld(worldId).catch(() => null);
      await api.batchSaveMapElements(
        worldId,
        targetMapId,
        currentWorld?.revision || world?.revision?.toString() || '0',
        newElements
      );
      if (targetMapId === selectedMapId) {
        setElements(newElements);
      }
    } catch (err) {
      console.warn('Batch save failed, falling back:', err);
    }
  };

  const handleSaveSettings = async (targetMapId: string, newSettings: MapSettings) => {
    if (!targetMapId || !world) return;
    const currentLayers = mapLayers[targetMapId] || [];
    const baseLayer = currentLayers.find((l) => l.kind === 'base') || currentLayers[0];
    if (!baseLayer) return;
    try {
      const currentWorld = await api.getWorld(worldId).catch(() => null);
      const updated = await api.updateMapLayer(
        worldId,
        targetMapId,
        baseLayer.id,
        currentWorld?.revision || world.revision?.toString() || '0',
        {
          style: {
            ...((baseLayer.style as Record<string, unknown>) || {}),
            backgroundColor: newSettings.backgroundColor,
            gridType: newSettings.grid.enabled ? newSettings.grid.type : 'free',
            gridSize: newSettings.grid.size,
            gridColor: newSettings.grid.color,
            gridOpacity: newSettings.grid.opacity,
            snapGrid: newSettings.snap.grid,
          },
        }
      );
      if (updated) {
        baseLayer.style = updated.style;
      }
    } catch (err) {
      console.warn('Failed to persist map settings:', err);
    }
  };

  const handleCreateMapSubmit = async (data: {
    name: string;
    width: number;
    height: number;
    gridType: 'square' | 'hex-flat' | 'hex-pointy' | 'triangle' | 'octagon' | 'free';
    backgroundColor: string;
    file: File | null;
  }) => {
    const created = await onCreateMap({
      name: data.name,
      width: data.width,
      height: data.height,
      file: data.file,
      backgroundColor: data.backgroundColor,
      gridType: data.gridType,
    });
    setCreateMapOpen(false);
    if (created?.id) {
      setSelectedMapId(created.id);
      setElements([]);
      setLoadedMapId(created.id);
    }
  };

  return (
    <div style={{ height: 'calc(100vh - 110px)', minHeight: '480px', display: 'flex', flexDirection: 'column' }}>
      {/* Main Canvas Area */}
      {maps.length === 0 ? (
        <div className="empty-state flex-1 flex flex-col items-center justify-center p-8 bg-neutral-900/50 rounded-xl border border-neutral-800">
          <div className="empty-state-icon text-3xl mb-3">
            <IconMap size={36} />
          </div>
          <div className="empty-state-title text-base font-semibold text-neutral-200 mb-1">
            暂无地图
          </div>
          <p className="empty-state-desc text-xs text-neutral-400 max-w-md text-center mb-4">
            支持纯色或网格画布，亦可导入底图图片。可自由规划地形、绘制势力范围并标记世界实体。
          </p>
          <Button
            variant="gold"
            onClick={() => setCreateMapOpen(true)}
            disabled={disabled}
            icon={<IconPlus size={13} />}
          >
            新建地图
          </Button>
        </div>
      ) : activeMap ? (
        <div style={{ flex: 1, minHeight: 0, minWidth: 0, display: 'flex', flexDirection: 'column', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-default)', overflow: 'hidden', background: 'var(--bg-canvas)' }}>
          <MapEditor
            key={activeMap.id}
            world={world}
            worldId={worldId}
            map={activeMap}
            maps={maps}
            cursorTick={cursorTick}
            onSelectMap={(nextId) => {
              setSelectedMapId(nextId);
              setElements([]);
              setLoadedMapId(null);
            }}
            onOpenAiFeature={() => setAiFeatureOpen(true)}
            layers={layers}
            initialElements={loadedMapId === activeMap.id ? elements : []}
            entities={entities}
            onSaveElements={(newElements) => handleSaveElements(activeMap.id, newElements)}
            onSaveSettings={(newSettings) => handleSaveSettings(activeMap.id, newSettings)}
            onCreateLayer={async (name) => {
              const res = await onCreateLayer(activeMap.id, {
                name,
                kind: 'overlay',
                opacity: 1,
              });
              return res || undefined;
            }}
            onCreateMap={async (data) => {
              const created = await onCreateMap(data);
              if (created?.id) {
                setSelectedMapId(created.id);
                setElements([]);
                setLoadedMapId(created.id);
              }
              return created;
            }}
            onDeleteMap={async (mapId) => {
              if (onDeleteMap) {
                await onDeleteMap(mapId);
                const remaining = maps.filter((m) => m.id !== mapId);
                setSelectedMapId(remaining[0]?.id || '');
                setElements([]);
                setLoadedMapId(null);
              }
            }}
            onSelectEntity={onSelectEntity}
            disabled={disabled}
          />
        </div>
      ) : null}

      {/* Create Map Modal */}
      <CreateMapModal
        isOpen={createMapOpen}
        onClose={() => setCreateMapOpen(false)}
        onCreate={handleCreateMapSubmit}
        existingMaps={maps}
      />

      {/* AI Assistant Modal */}
      <AiAssistantModal
        isOpen={aiFeatureOpen}
        onClose={() => setAiFeatureOpen(false)}
        title="生成地标建议"
        description={activeMap ? `根据当前世界设定，为地图「${activeMap.name}」补充地标或势力参考` : '补充地标或势力参考'}
        promptCompiler={(helper: string) =>
          buildMapFeaturePrompt({
            world: world || {
              id: worldId,
              name: '当前世界',
              genre: 'Fantasy',
              revision: '0',
              description: '',
            },
            mapName: activeMap?.name || '主地图',
            mapWidth: activeMap?.width || 1200,
            mapHeight: activeMap?.height || 800,
            entities,
            existingElements: elements.map(el => ({
              id: el.id,
              type: el.type,
              name: (el.data.label as string) || (el.data.name as string) || (el.data.text as string),
              x: el.transform.x,
              y: el.transform.y,
            })),
            ...(helper ? { userPrompt: helper } : {}),
          })
        }
        onApplyResult={async (rawText: string) => {
          const parsed = extractJsonFromText(rawText);
          if (parsed && typeof parsed === 'object') {
            const data = parsed as Record<string, unknown>;
            if (activeMap) {
              const isPolygon = data.kind === 'polygon' || data.kind === 'region';
              let points: Array<{ x: number; y: number }> = [];
              let posX = Number(data.x) || 300;
              let posY = Number(data.y) || 300;
              let w = 60;
              let h = 60;

              if (isPolygon && typeof data.polygonCoords === 'string') {
                const pairs = data.polygonCoords.split(';').map(p => p.trim()).filter(Boolean);
                points = pairs.map(p => {
                  const [px, py] = p.split(',').map(Number);
                  return { x: px || 0, y: py || 0 };
                });
                if (points.length >= 3) {
                  const minX = Math.min(...points.map(p => p.x));
                  const minY = Math.min(...points.map(p => p.y));
                  const maxX = Math.max(...points.map(p => p.x));
                  const maxY = Math.max(...points.map(p => p.y));
                  posX = minX;
                  posY = minY;
                  w = Math.max(10, maxX - minX);
                  h = Math.max(10, maxY - minY);
                }
              }

              const newEl: MapElement = {
                id: `el-${Date.now().toString(36)}`,
                mapId: activeMap.id,
                layerId: layers[0]?.id || 'default',
                type: isPolygon ? 'region' : 'marker',
                transform: {
                  x: posX,
                  y: posY,
                  width: w,
                  height: h,
                  rotation: 0,
                },
                style: {
                  fillColor: (data.color as string) || (isPolygon ? '#3b82f6' : '#e53e3e'),
                  ...(isPolygon ? { fillOpacity: 0.35, strokeColor: '#1d4ed8', strokeWidth: 2 } : {}),
                },
                data: {
                  ...(isPolygon ? {
                    name: (data.name as string) || 'AI领地',
                    category: 'custom',
                    points: points.length >= 3 ? points : [
                      { x: posX, y: posY },
                      { x: posX + 100, y: posY },
                      { x: posX + 100, y: posY + 80 },
                      { x: posX, y: posY + 80 },
                    ],
                    closed: true,
                  } : {
                    label: (data.name as string) || (data.label as string) || 'AI地标',
                    icon: 'pin',
                  }),
                  ...(data.metadata && typeof data.metadata === 'object' ? { metadata: data.metadata } : {}),
                },
                entityId: typeof data.entityId === 'string' && data.entityId ? data.entityId : undefined,
                visible: true,
                locked: false,
                zIndex: isPolygon ? 5 : 15,
              };
              await handleSaveElements(selectedMapId, [...elements, newEl]);
            }
          }
        }}
      />
    </div>
  );
}
