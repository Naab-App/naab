import { useMemo, useState } from 'react';
import type { SortOrder } from '@naab/shared/listing';
import type {
  ColumnDef,
  Row,
  SortingFn,
  SortingState
} from '@tanstack/react-table';

export type { SortOrder } from '@naab/shared/listing';

export type DataTableSortType = 'string' | 'number' | 'date' | 'boolean';

type ColumnSortDefinition<TSortBy extends string = string> = {
  field: TSortBy;
  type?: DataTableSortType;
};

type ColumnSortMappingValue<TSortBy extends string = string> =
  | TSortBy
  | ColumnSortDefinition<TSortBy>;

export type ColumnSortMapping<TSortBy extends string = string> = Record<
  string,
  ColumnSortMappingValue<TSortBy>
>;

export interface TableSortParams<T extends string = string> {
  sortBy?: T;
  sortOrder?: SortOrder;
}

export interface TableSortHook<TSortBy extends string = string> {
  sorting: SortingState;
  sortParams: TableSortParams<TSortBy>;
  onSortingChange: (next: SortingState) => void;
  columnSortMapping: ColumnSortMapping<TSortBy>;
}

function parseSortDefinition<TSortBy extends string>(
  value: ColumnSortMappingValue<TSortBy> | undefined
): { field?: TSortBy; type?: DataTableSortType } {
  if (!value) return {};
  if (typeof value === 'string') return { field: value };

  return { field: value.field, type: value.type };
}

const isNil = (value: unknown) =>
  value === null || value === undefined || value === '';

function compareNil(left: unknown, right: unknown): number | null {
  const leftNil = isNil(left);
  const rightNil = isNil(right);
  if (!leftNil && !rightNil) return null;
  if (leftNil && rightNil) return 0;

  return leftNil ? 1 : -1;
}

function compareValues(
  left: unknown,
  right: unknown,
  type: DataTableSortType
): number {
  const nilCompare = compareNil(left, right);
  if (nilCompare !== null) return nilCompare;

  if (type === 'number') {
    const leftNumber = Number(left);
    const rightNumber = Number(right);

    return Number.isFinite(leftNumber) && Number.isFinite(rightNumber)
      ? leftNumber - rightNumber
      : compareValues(left, right, 'string');
  }

  if (type === 'date') {
    const leftTime = left instanceof Date ? left.getTime() : Date.parse(String(left));
    const rightTime =
      right instanceof Date ? right.getTime() : Date.parse(String(right));

    return Number.isFinite(leftTime) && Number.isFinite(rightTime)
      ? leftTime - rightTime
      : compareValues(left, right, 'string');
  }

  if (type === 'boolean') {
    return typeof left === 'boolean' && typeof right === 'boolean'
      ? Number(left) - Number(right)
      : compareValues(left, right, 'string');
  }

  return String(left).localeCompare(String(right), undefined, {
    numeric: true,
    sensitivity: 'base'
  });
}

function inferSortType(left: unknown, right: unknown): DataTableSortType {
  const sample = isNil(left) ? right : left;
  if (typeof sample === 'number') return 'number';
  if (typeof sample === 'boolean') return 'boolean';
  if (
    sample instanceof Date ||
    (typeof sample === 'string' &&
      /^\d{4}-\d{2}-\d{2}/.test(sample) &&
      Number.isFinite(Date.parse(sample)))
  ) {
    return 'date';
  }

  return 'string';
}

function getRowSortValue<TData>(
  row: Row<TData>,
  columnId: string,
  sortField: string
): unknown {
  const original = row.original;
  if (
    original &&
    typeof original === 'object' &&
    sortField in original
  ) {
    return (original as Record<string, unknown>)[sortField];
  }

  return row.getValue(columnId);
}

function createDataTableSortingFn<TData>(
  resolvedType?: DataTableSortType,
  sortField?: string
): SortingFn<TData> {
  return (leftRow, rightRow, columnId) => {
    const left = sortField
      ? getRowSortValue(leftRow, columnId, sortField)
      : leftRow.getValue(columnId);
    const right = sortField
      ? getRowSortValue(rightRow, columnId, sortField)
      : rightRow.getValue(columnId);

    const type =
      resolvedType ??
      (!sortField
        ? leftRow
            .getAllCells()
            .find((cell) => cell.column.id === columnId)?.column.columnDef.meta
            ?.sortType
        : undefined) ??
      inferSortType(left, right);

    return compareValues(left, right, type);
  };
}

export function getTableSortParams<T extends string>(
  sorting: SortingState,
  columnMapping: ColumnSortMapping<T>
): TableSortParams<T> {
  const sort = sorting[0];
  const { field: mappedField } = parseSortDefinition(
    sort ? columnMapping[sort.id] : undefined
  );
  if (!sort || !mappedField) return {};

  return { sortBy: mappedField, sortOrder: sort.desc ? 'desc' : 'asc' };
}

export function applyColumnSortMapping<TData, TValue>(
  columns: ColumnDef<TData, TValue>[],
  mapping?: ColumnSortMapping,
  clientSortedColumnIds: string[] = []
): ColumnDef<TData, TValue>[] {
  return columns.map((col) => {
    const id =
      ('accessorKey' in col && col.accessorKey && String(col.accessorKey)) ||
      ('id' in col && col.id) ||
      '';
    if (!id || id === 'actions') return col;

    const { field: sortField, type } = parseSortDefinition(mapping?.[id]);
    const sortingFn =
      col.sortingFn ??
      createDataTableSortingFn<TData>(col.meta?.sortType ?? type, sortField);

    return !clientSortedColumnIds.includes(id) && mapping && !mapping[id]
      ? { ...col, enableSorting: false, sortingFn }
      : { ...col, sortingFn };
  });
}

export function useTableSort<TSortBy extends string>(
  mapping: ColumnSortMapping<TSortBy>,
  initialSorting: SortingState = []
): TableSortHook<TSortBy> {
  const [sorting, setSorting] = useState<SortingState>(initialSorting);
  const sortParams = useMemo(
    () => getTableSortParams(sorting, mapping),
    [sorting, mapping]
  );

  return {
    sorting,
    sortParams,
    onSortingChange: setSorting,
    columnSortMapping: mapping
  };
}
