import type {
  CommandPaletteLevelState,
  CommandPaletteRootLevel
} from '@/@types/core/command-palette';
import type { CommandPaletteUnifiedEntitySearchEntityBucket } from '@/lib/convex/data/command-palette';
import type { CommandPaletteUnifiedEntitySearchQueryParams } from '@/lib/convex/data/command-palette';
import type { EntityActionType } from '@/hooks/core/entity-actions';

export const ROOT_LEVEL: CommandPaletteRootLevel = {
  type: 'root',
  query: ''
};

export const MIN_SEARCH_LENGTH = 1;
export const GLOBAL_SEARCH_LIMIT = 5;
export const DRILLDOWN_SEARCH_LIMIT = 200;
export const NESTED_STEP_PREFETCH_STALE_TIME_MS = 30_000;

export const fetchNextPage = async () => undefined;

export type EntitySearchBucket =
  keyof CommandPaletteUnifiedEntitySearchEntityBucket;

export type UnifiedSearchBucket = NonNullable<
  CommandPaletteUnifiedEntitySearchQueryParams['buckets']
>[number];

export const ENTITY_SEARCH_BUCKETS: Record<EntityActionType, EntitySearchBucket> =
  {
    branches: 'branches',
    reports: 'exportJobs',
    treatments: 'treatments',
    medicines: 'medicines',
    stock: 'stockItems',
    allergies: 'allergies'
  };

export const GLOBAL_ENTITY_SEARCH_BUCKETS = Object.entries(
  ENTITY_SEARCH_BUCKETS
).map(([entityType, bucket]) => ({
  entityType: entityType as EntityActionType,
  bucket
}));

export const SEARCHABLE_LEVEL_TYPES = new Set<CommandPaletteLevelState['type']>(
  ['root', 'patients', 'staff', 'sales', 'entityList']
);
