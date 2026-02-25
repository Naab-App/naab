import type { UseQueryOptions } from '@tanstack/react-query';

export interface SavedFilterResponse {
  id: string;
  name: string;
  feature: string;
  filterData: Record<string, unknown>;
  organizationId: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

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
