import { useCallback, useMemo, useState } from 'react';
import type { ColumnDef, SortingState } from '@tanstack/react-table';

export type SortOrder = 'asc' | 'desc';

export type ColumnSortMapping<TSortBy extends string = string> = Record<
  string,
  TSortBy
>;

export interface SortingParams<T extends string = string> {
  sortBy?: T;
  sortOrder?: SortOrder;
}

export function getSortingParams<T extends string>(
  sorting: SortingState,
  columnMapping: ColumnSortMapping<T>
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

export function applyColumnSortMapping<TData, TValue>(
  columns: ColumnDef<TData, TValue>[],
  mapping: ColumnSortMapping,
  clientSortedColumnIds: string[] = []
): ColumnDef<TData, TValue>[] {
  return columns.map((col) => {
    const id =
      ('accessorKey' in col && col.accessorKey
        ? String(col.accessorKey)
        : '') || ('id' in col && col.id ? col.id : '');

    if (!id || id === 'actions') return col;

    const isClientOnlySort = clientSortedColumnIds.includes(id);

    if (!isClientOnlySort && !(id in mapping)) {
      return { ...col, enableSorting: false };
    }

    return col;
  });
}

export type ServerSortHook = ReturnType<typeof useServerSort>;

export function useServerSort<TSortBy extends string>(
  mapping: ColumnSortMapping<TSortBy>,
  initialSorting: SortingState = []
) {
  const [sorting, setSorting] = useState<SortingState>(initialSorting);

  const sortParams = useMemo(
    () => getSortingParams(sorting, mapping),
    [sorting, mapping]
  );

  const onSortingChange = useCallback((next: SortingState) => {
    setSorting(next);
  }, []);

  return { sorting, sortParams, onSortingChange, columnSortMapping: mapping };
}

export function buildQueryParams<TParams extends Record<string, unknown>>(
  params: TParams
): TParams | undefined {
  return Object.keys(params).length > 0 ? params : undefined;
}
