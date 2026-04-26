import type { UnbrandConvexIds } from '@/lib/convex/ids';
import type { api } from '@convex-be/_generated/api';
import type { FunctionArgs, FunctionReturnType } from 'convex/server';

export type SavedFilterListResponse = FunctionReturnType<
  typeof api.savedFilters.list
>;
export type SavedFilterResponse = SavedFilterListResponse[number];

export type CreateSavedFilterRequest = Omit<
  UnbrandConvexIds<FunctionArgs<typeof api.savedFilters.create>>,
  'clinicId'
>;
export type CreateSavedFilterResponse = FunctionReturnType<
  typeof api.savedFilters.create
>;

export type UpdateSavedFilterRequest = Omit<
  UnbrandConvexIds<FunctionArgs<typeof api.savedFilters.update>>,
  'filterId' | 'clinicId'
>;
export type UpdateSavedFilterResponse = FunctionReturnType<
  typeof api.savedFilters.update
>;

export type DeleteSavedFilterResponse = FunctionReturnType<
  typeof api.savedFilters.remove
>;

export type GetSavedFiltersQueryParams = Omit<
  UnbrandConvexIds<FunctionArgs<typeof api.savedFilters.list>>,
  'clinicId'
>;

export interface SavedFiltersQueryOptions {
  enabled?: boolean;
}
