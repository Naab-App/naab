import type { CommandPaletteUnifiedEntitySearchEntityBucket } from '@/lib/convex/data/command-palette';
import type { CommandPaletteLevelState } from '@/@types/core/command-palette';
import type { EntityActionType } from '@/hooks/core/entity-actions';

export const MIN_SEARCH_LENGTH = 1;
export const GLOBAL_SEARCH_LIMIT = 5;
export const DRILLDOWN_SEARCH_LIMIT = 200;
export const NESTED_STEP_PREFETCH_STALE_TIME_MS = 30_000;

type EntitySearchBucket = keyof CommandPaletteUnifiedEntitySearchEntityBucket;

export const ENTITY_SEARCH_BUCKETS = {
  branches: 'branches',
  reports: 'exportJobs',
  treatments: 'treatments',
  medicines: 'medicines',
  stock: 'stockItems',
  allergies: 'allergies'
} as const satisfies Record<EntityActionType, EntitySearchBucket>;

export const GLOBAL_ENTITY_SEARCH_BUCKETS = (
  Object.keys(ENTITY_SEARCH_BUCKETS) as EntityActionType[]
).map((entityType) => ({
  entityType,
  bucket: ENTITY_SEARCH_BUCKETS[entityType]
}));

export const SEARCHABLE_LEVEL_TYPES = new Set<CommandPaletteLevelState['type']>([
  'root',
  'patients',
  'staff',
  'sales',
  'entityList'
]);
