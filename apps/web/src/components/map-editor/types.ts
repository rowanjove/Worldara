import type {
  WorldMap,
  MapLayer,
  MapElement,
  MapElementType,
  MapSettings,
  TileData,
  TileFill,
  TilePreset,
  RegionData,
  RegionHalo,
  RegionTile,
  MapCategory,
  Entity,
} from '../../lib/types';

export type ToolType =
  | 'select'   // [V]
  | 'hand'     // [H]
  | 'tile'     // [B]
  | 'brush'    // [B]
  | 'eraser'   // [E]
  | 'text'     // [T]
  | 'shape'    // [S]
  | 'image'    // [I]
  | 'marker'   // [M]
  | 'region'   // [R]
  | 'path';    // [P]

export type SaveStatus = 'saved' | 'saving' | 'error';

export interface ViewportState {
  x: number;
  y: number;
  zoom: number;
}

export interface SnapGuide {
  orientation: 'horizontal' | 'vertical';
  position: number;
  start: number;
  end: number;
}

export interface MapEditorState {
  currentTool: ToolType;
  selectedElementIds: string[];
  activeLayerId: string;
  viewport: ViewportState;
  brushPreset: TilePreset;
  brushRadius: number; // 1, 3, 5
  activeModal: 'none' | 'createMap' | 'gridGenerator' | 'aiFeature';
  filterCategoryId?: string | undefined;
  isEditingVertices?: boolean | undefined;
}


export interface HistoryCommand {
  description: string;
  execute(): void;
  undo(): void;
}

export const DEFAULT_MAP_SETTINGS: MapSettings = {
  backgroundColor: '#18191c',
  backgroundOpacity: 1,
  grid: {
    enabled: true,
    type: 'hex-flat',
    size: 40,
    gap: 0,
    offsetX: 0,
    offsetY: 0,
    color: '#3f424e',
    opacity: 0.4,
    snap: true,
  },
  snap: {
    grid: true,
    elements: true,
    centers: true,
    edges: true,
    vertices: false,
  },
};

export const DEFAULT_TILE_PRESETS: TilePreset[] = [
  {
    id: 'preset-forest',
    name: '森林',
    shape: 'hexagon',
    fill: { type: 'color', color: '#386641' },
    strokeColor: '#284d30',
    strokeWidth: 1,
    category: 'terrain',
  },
  {
    id: 'preset-grassland',
    name: '草原',
    shape: 'hexagon',
    fill: { type: 'color', color: '#6a994e' },
    strokeColor: '#4d7337',
    strokeWidth: 1,
    category: 'terrain',
  },
  {
    id: 'preset-mountain',
    name: '山脉',
    shape: 'hexagon',
    fill: { type: 'color', color: '#8d99ae' },
    strokeColor: '#5c677d',
    strokeWidth: 1,
    category: 'terrain',
  },
  {
    id: 'preset-water',
    name: '水域',
    shape: 'hexagon',
    fill: { type: 'color', color: '#2b6cb0' },
    strokeColor: '#1a4971',
    strokeWidth: 1,
    category: 'terrain',
  },
  {
    id: 'preset-desert',
    name: '沙漠',
    shape: 'hexagon',
    fill: { type: 'color', color: '#d4a373' },
    strokeColor: '#b08051',
    strokeWidth: 1,
    category: 'terrain',
  },
  {
    id: 'preset-snow',
    name: '雪原',
    shape: 'hexagon',
    fill: { type: 'color', color: '#e0e1dd' },
    strokeColor: '#a7a9a4',
    strokeWidth: 1,
    category: 'terrain',
  },
  {
    id: 'preset-wasteland',
    name: '荒原',
    shape: 'hexagon',
    fill: { type: 'color', color: '#7f5539' },
    strokeColor: '#583a25',
    strokeWidth: 1,
    category: 'terrain',
  },
  {
    id: 'preset-citadel',
    name: '石砌要塞',
    shape: 'hexagon',
    fill: { type: 'color', color: '#64748b' },
    strokeColor: '#334155',
    strokeWidth: 1.5,
    category: 'civilization',
  },
];
