import type { UnbrandConvexIds } from '@/lib/convex/ids';
import type { api } from '@convex-be/_generated/api';
import type { FunctionArgs, FunctionReturnType } from 'convex/server';

export type CommandPaletteUnifiedEntitySearchResponse = FunctionReturnType<
  typeof api.commandPalette.unifiedEntitySearch
>;

export type CommandPaletteUnifiedEntitySearchQueryParams = UnbrandConvexIds<
  FunctionArgs<typeof api.commandPalette.unifiedEntitySearch>
>;

export type CommandPaletteUnifiedEntitySearchPatient =
  CommandPaletteUnifiedEntitySearchResponse['patients'][number];

export type CommandPaletteUnifiedEntitySearchStaff =
  CommandPaletteUnifiedEntitySearchResponse['staff'][number];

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
