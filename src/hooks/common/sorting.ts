import type { SortingState } from '@tanstack/react-table';

export type SortOrder = 'asc' | 'desc';

export interface SortingParams<T extends string = string> {
  sortBy?: T;
  sortOrder?: SortOrder;
}

export function getSortingParams<T extends string>(
  sorting: SortingState,
  columnMapping: Record<string, T>
): SortingParams<T> {
  if (sorting.length === 0) return {};

  const [sort] = sorting;
  if (!sort) return {};

  const mappedField = columnMapping[sort.id];
  if (!mappedField) return {};

  return {
    sortBy: mappedField,
    sortOrder: sort.desc ? 'desc' : 'asc'
  };
}

export function buildQueryParams<TParams extends Record<string, unknown>>(
  params: TParams
): TParams | undefined {
  return Object.keys(params).length > 0 ? params : undefined;
}
