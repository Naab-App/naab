import type { UnbrandConvexIds } from '@/lib/convex/ids';
import type { api } from '@convex-be/_generated/api';
import type { FunctionArgs, FunctionReturnType } from 'convex/server';

type CommandPaletteUnifiedEntitySearchResponse = FunctionReturnType<
  typeof api.commandPalette.unifiedEntitySearch
>;

export type CommandPaletteUnifiedEntitySearchQueryParams = UnbrandConvexIds<
  FunctionArgs<typeof api.commandPalette.unifiedEntitySearch>
>;



export type CommandPaletteUnifiedEntitySearchEntityBucket = Pick<
  CommandPaletteUnifiedEntitySearchResponse,
  | 'branches'
  | 'treatments'
  | 'allergies'
  | 'stockItems'
  | 'medicines'
  | 'exportJobs'
>;

export interface CommandPaletteQueryOptions {
  enabled?: boolean;
}
