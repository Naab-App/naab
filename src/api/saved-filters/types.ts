import type { UseQueryOptions } from '@tanstack/react-query';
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

export type SavedFiltersQueryOptions<TData> = Omit<
  UseQueryOptions<TData, unknown>,
  'queryFn' | 'queryKey'
>;
