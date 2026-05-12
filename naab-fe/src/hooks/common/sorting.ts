import { useCallback, useMemo, useState } from 'react';
import type { SortOrder } from '@naab/shared/listing';
import type { ColumnDef, SortingState } from '@tanstack/react-table';

export type { SortOrder } from '@naab/shared/listing';

export type ColumnSortMapping<TSortBy extends string = string> = Record<
  string,
  TSortBy
>;

export interface TableSortParams<T extends string = string> {
  sortBy?: T;
  sortOrder?: SortOrder;
}

export function getTableSortParams<T extends string>(
  sorting: SortingState,
  columnMapping: ColumnSortMapping<T>
): TableSortParams<T> {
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

export type TableSortHook = ReturnType<typeof useTableSort>;

export function useTableSort<TSortBy extends string>(
  mapping: ColumnSortMapping<TSortBy>,
  initialSorting: SortingState = []
) {
  const [sorting, setSorting] = useState<SortingState>(initialSorting);

  const sortParams = useMemo(
    () => getTableSortParams(sorting, mapping),
    [sorting, mapping]
  );

  const onSortingChange = useCallback((next: SortingState) => {
    setSorting(next);
  }, []);

  return { sorting, sortParams, onSortingChange, columnSortMapping: mapping };
}
