import type { LegacyDataHookOptions } from './legacy-query-options';
import type { ConvexSavedFilter } from '@/lib/convex/api';

export type SavedFilterResponse = ConvexSavedFilter;

export interface CreateSavedFilterRequest {
  name: string;
  feature: string;
  filterData: Record<string, unknown>;
}

export interface UpdateSavedFilterRequest {
  name?: string;
  filterData?: Record<string, unknown>;
}

export interface GetSavedFiltersParams {
  feature: string;
}

export type SavedFiltersQueryOptions<TData> = LegacyDataHookOptions<TData>;
