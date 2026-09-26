export type CanonStatus = 'draft' | 'pending' | 'canon' | 'retconned' | 'archived';

export interface World {
  id: string;
  name: string;
  genre: string;
  description: string;
  revision: string;
  currentTick?: string;
  defaultCalendarVersionId?: string | null;
  archivedAt?: string | null;
  slug?: string;
  canonStrategy?: string;
  createdAt?: string;
  updatedAt?: string;
}


export interface SchemaField {
  id?: string;
  key?: string;
  label?: string;
  type?: string;
  value_type?: string;
  cardinality?: 'one' | 'many';
  required?: boolean;
  description?: string;
  storage_mode?: string;
  validation_json?: Record<string, unknown>;
}

export interface EntityType {
  id: string;
  worldId: string;
  typeKey: string;
  label: string;
  schemaVersion: number;
  schema: {
    fields?: SchemaField[];
    [key: string]: unknown;
  };
  createdAt?: string;
  updatedAt?: string;
}

export interface Entity {
  id: string;
  worldId: string;
  typeId: string;
  name: string;
  subtitle: string;
  parentEntityId?: string | null;
  document: Record<string, unknown>;
  documentText?: string;
  tags?: string[];
  canonStatus: CanonStatus;
  revision: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface RelationType {
  id: string;
  worldId: string;
  forwardLabel: string;
  inverseLabel?: string;
  symmetric: boolean;
  sourceTypeIds: string[];
  targetTypeIds: string[];
}

export interface Relation {
  id: string;
  worldId: string;
  sourceEntityId: string;
  targetEntityId: string;
  relationTypeId: string;
  validFromTick?: string;
  validToTick?: string;
  description: string;
  canonStatus: CanonStatus;
}

export interface WorldEvent {
  id: string;
  worldId: string;
  name: string;
  eventType: string;
  startTick: string;
  endTick?: string;
  participantIds?: string[];
  participantRoles?: Array<{ entityId: string; role: string }>;
  effects?: Array<{
    id?: string;
    type: string;
    targetId?: string;
    payload?: Record<string, unknown>;
    sequence?: number;
  }>;
  canonStatus: CanonStatus;
  description: string;
}

export interface WorldMap {
  id: string;
  worldId: string;
  name: string;
  crs: string;
  width: number;
  height: number;
  assetId?: string;
}

export interface MapLayer {
  id: string;
  mapId: string;
  name: string;
  kind: 'base' | 'overlay' | 'annotation';
  sortOrder: number;
  visible: boolean;
  opacity: number;
  style: Record<string, unknown>;
}

export interface MapFeature {
  id: string;
  mapId: string;
  layerId?: string;
  entityId?: string;
  kind: 'marker' | 'polygon' | 'polyline' | 'label';
  geometry: {
    type: string;
    coordinates: number[] | number[][] | number[][][];
  };
  style?: Record<string, unknown>;
  properties?: Record<string, unknown>;
}

export type MapElementType =
  | 'tile'
  | 'text'
  | 'shape'
  | 'image'
  | 'marker'
  | 'region'
  | 'path';

export interface MapTransform {
  x: number;
  y: number;
  width?: number | undefined;
  height?: number | undefined;
  rotation?: number | undefined;
}

export interface MapElement {
  id: string;
  mapId: string;
  layerId: string;
  type: MapElementType;
  transform: MapTransform;
  style: Record<string, unknown>;
  data: Record<string, unknown>;
  entityId?: string | undefined;
  categoryId?: string | undefined;
  visible: boolean;
  locked: boolean;
  zIndex: number;
  createdAt?: string | undefined;
  updatedAt?: string | undefined;
}


export interface MapSettings {
  backgroundColor: string;
  backgroundImageUrl?: string;
  backgroundOpacity?: number;
  grid: {
    enabled: boolean;
    type: 'square' | 'hex-flat' | 'hex-pointy' | 'triangle' | 'octagon';
    size: number;
    gap: number;
    offsetX: number;
    offsetY: number;
    color: string;
    opacity: number;
    snap: boolean;
  };
  snap: {
    grid: boolean;
    elements: boolean;
    centers: boolean;
    edges: boolean;
    vertices: boolean;
  };
}

export type TileFill =
  | {
      type: 'color';
      color: string;
    }
  | {
      type: 'gradient';
      colors: string[];
      angle?: number;
    }
  | {
      type: 'image';
      assetId: string;
      fit: 'cover' | 'contain' | 'stretch';
      offsetX?: number;
      offsetY?: number;
      scale?: number;
    };

export interface TileData {
  shape: 'triangle' | 'square' | 'hexagon' | 'octagon' | 'octagon_gap' | 'polygon' | 'circle';
  isOctagonGap?: boolean;
  sides?: number;
  grid?: {
    q?: number;
    r?: number;
    row?: number;
    column?: number;
  };
  fill: TileFill;
  label?: string;
  metadata?: Record<string, unknown>;
}

export interface RegionHalo {
  enabled: boolean;
  color: string;
  width: number;
  blur: number;
  opacity: number;
  mode: 'outer' | 'inner' | 'both';
}

export interface RegionTile {
  id?: string | undefined;
  x: number;
  y: number;
  worldX?: number | undefined;
  worldY?: number | undefined;
  shape?: string | undefined;
  width?: number | undefined;
  height?: number | undefined;
  hexType?: string | undefined;
  q?: number | undefined;
  r?: number | undefined;
}

export interface RegionData {
  name?: string | undefined;
  category: 'faction' | 'terrain' | 'climate' | 'danger' | 'custom';
  points: Array<{
    x: number;
    y: number;
  }>;
  tiles?: RegionTile[] | undefined;
  closed: boolean;
  halo?: RegionHalo | undefined;
  metadata?: Record<string, string | number | boolean> | undefined;
}

export interface PathData {
  points: Array<{ x: number; y: number }>;
  name?: string | undefined;
  metadata?: Record<string, string | number | boolean> | undefined;
}

export interface MapCategory {
  id: string;
  worldId: string;
  mapId?: string;
  parentId?: string;
  name: string;
  type?: string;
  color?: string;
  icon?: string;
}

export interface TilePreset {
  id: string;
  name: string;
  shape: 'triangle' | 'square' | 'hexagon' | 'octagon' | 'polygon' | 'circle';
  fill: TileFill;
  strokeColor?: string;
  strokeWidth?: number;
  category?: string;
}


export interface ValidationIssue {
  ruleCode: string;
  severity: 'error' | 'warning' | 'info' | string;
  message: string;
  subjectId?: string;
}

export interface SearchResult {
  kind: string;
  id: string;
  title: string;
  snippet: string;
}

export interface ProposalChange {
  id: string;
  command: string;
  payload: Record<string, unknown>;
  dependsOn: string[];
  evidenceRefs: string[];
  confidence: number;
  userDecision: 'pending' | 'accepted' | 'rejected';
}

export interface Proposal {
  id: string;
  status: string;
  request: string;
  baseRevision: string;
  provider: string;
  model?: string;
  promptVersion: string;
  changes: ProposalChange[];
  citations: string[];
  unknowns: string[];
}

export type TimelineBranchStatus = 'main' | 'sandbox' | 'alternate' | 'archived';

export interface TimelineBranch {
  id: string;
  worldId: string;
  name: string;
  parentBranchId?: string | null;
  forkTick?: string | null;
  forkRevision?: string | null;
  status: TimelineBranchStatus;
  createdAt?: string;
}

export interface Claim {
  id: string;
  worldId: string;
  branchId?: string;
  subjectEntityId?: string;
  predicateKey: string;
  objectKind: 'scalar' | 'entity' | 'json';
  value?: unknown;
  objectEntityId?: string;
  assertedByEntityId?: string;
  knownByEntityIds: string[];
  truthStatus: 'true' | 'false' | 'disputed' | 'unknown' | 'author_undecided';
  claimKind: 'belief' | 'rumor' | 'official_record' | 'testimony' | 'prophecy' | 'legend' | 'secret' | 'hypothesis';
  canonStatus: CanonStatus;
}

export interface ValidationRule {
  id: string;
  worldId: string;
  name: string;
  description?: string;
  severity: string;
  target: string;
  assert: Record<string, unknown>;
  message?: string;
  enabled: boolean;
}

export interface Work {
  id: string;
  worldId: string;
  title: string;
  type: string;
  description?: string;
}

export interface Chapter {
  id: string;
  worldId: string;
  workId: string;
  title: string;
  orderIndex: number;
}

export interface Scene {
  id: string;
  worldId: string;
  workId: string;
  chapterId: string;
  title?: string;
  orderIndex: number;
  sceneTick?: string;
  povCharacterId?: string;
  locationEntityId?: string;
  participantEntityIds: string[];
  plotlineIds: string[];
  proseText: string;
  status: string;
}

export interface Plotline {
  id: string;
  worldId: string;
  title: string;
  summary: string;
  status: string;
  currentStage: string;
  characterEntityIds: string[];
  eventIds: string[];
}

export interface ContinuityReview {
  sceneId: string;
  pass: boolean;
  issues: Array<{ code: string; severity: string; message: string }>;
}

export interface WorldSnapshot {
  atTick: string;
  worldRevision: string;
  entities: Entity[];
  facts: Array<{
    id: string;
    subjectEntityId: string;
    predicateKey: string;
    objectKind: string;
    value?: unknown;
    canonStatus: CanonStatus;
  }>;
  relations: Relation[];
  activeEvents: WorldEvent[];
  mapFeatures: MapFeature[];
}

export interface ImportInspection {
  format: string;
  version: number;
  worldId: string;
  worldName: string;
  hash: string;
  counts: {
    entityTypes?: number;
    entities?: number;
    facts?: number;
    relationTypes?: number;
    relations?: number;
    events?: number;
    maps?: number;
    works?: number;
    chapters?: number;
    scenes?: number;
    plotlines?: number;
    [key: string]: number | undefined;
  };
}

export interface ImportCommitResult {
  world: World;
  sourceHash: string;
  counts: Record<string, number>;
}

export interface WorldCheckpoint {
  id: string;
  worldId: string;
  label: string;
  description: string;
  revision: string;
  stats: {
    entities: number;
    facts: number;
    relations: number;
    events: number;
    maps: number;
    features: number;
  };
  createdAt: string;
}

export type ForeshadowingStatus = 'open' | 'resolved' | 'abandoned';

export interface Foreshadowing {
  id: string;
  worldId: string;
  title: string;
  description?: string;
  setupSceneId: string;
  setupTick?: string;
  payoffSceneId?: string;
  payoffTick?: string;
  relatedEntityIds: string[];
  plotlineId?: string;
  status: ForeshadowingStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface ForeshadowingReviewIssue {
  code: 'PREMATURE_PAYOFF' | 'DUPLICATE_PAYOFF' | 'ORPHANED_PAYOFF' | 'UNRESOLVED_FORESHADOWING';
  foreshadowingId: string;
  message: string;
  severity: 'info' | 'warning' | 'error';
}

export interface ForeshadowingAuditResult {
  totalForeshadowings: number;
  resolvedCount: number;
  openCount: number;
  abandonedCount: number;
  issues: ForeshadowingReviewIssue[];
}

export interface CalendarMonth {
  id: string;
  name: string;
  days: number;
}

export interface CalendarEra {
  id: string;
  name: string;
  abbreviation: string;
  startTick: string;
  endTick?: string;
}

export interface CalendarDefinition {
  id: string;
  name: string;
  yearZero: number;
  daysPerWeek: number;
  weekdays: string[];
  months: CalendarMonth[];
  eras: CalendarEra[];
  leapRule?: {
    everyYears: number;
    extraDays: number;
    monthId?: string;
  };
}

export interface CalendarVersion {
  id: string;
  calendarId: string;
  version: number;
  definition: CalendarDefinition;
  createdAt: string;
}

export interface CalendarRecord {
  id: string;
  worldId: string;
  name: string;
  defaultVersionId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ConvertedWorldDate {
  calendarId?: string;
  year?: number;
  month?: number;
  day?: number;
  precision?: string;
  tick?: string;
  display?: string;
  eraId?: string;
}

export interface WorldBibleExportOptions {
  includeDrafts: boolean;
  includeManuscripts: boolean;
  includeFacts: boolean;
  includeRelations: boolean;
  includeTimeline: boolean;
  authorName?: string;
  versionLabel?: string;
}
