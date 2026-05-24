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

interface ColumnSortDefinition<TSortBy extends string = string> {
  field: TSortBy;
  type?: DataTableSortType;
}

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

function resolveColumnSort<TSortBy extends string>(
  value: ColumnSortMappingValue<TSortBy> | undefined
): { field?: TSortBy; type?: DataTableSortType } {
  if (!value) return {};
  if (typeof value === 'string') return { field: value };

  return { field: value.field, type: value.type };
}

const isNil = (value: unknown) =>
  value === null || value === undefined || value === '';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object';

function compareNil(left: unknown, right: unknown): number | null {
  const leftNil = isNil(left);
  const rightNil = isNil(right);
  if (!leftNil && !rightNil) return null;
  if (leftNil && rightNil) return 0;

  return leftNil ? 1 : -1;
}

function compareAfterNil(
  left: unknown,
  right: unknown,
  compare: (left: unknown, right: unknown) => number
): number {
  const nilCompare = compareNil(left, right);
  if (nilCompare !== null) return nilCompare;

  return compare(left, right);
}

function compareString(left: unknown, right: unknown): number {
  return compareAfterNil(left, right, (l, r) =>
    String(l).localeCompare(String(r), undefined, {
      numeric: true,
      sensitivity: 'base'
    })
  );
}

function compareNumber(left: unknown, right: unknown): number {
  return compareAfterNil(left, right, (l, r) => {
    const ln = Number(l);
    const rn = Number(r);

    return Number.isFinite(ln) && Number.isFinite(rn)
      ? ln - rn
      : compareString(l, r);
  });
}

function toTime(value: unknown): number {
  return value instanceof Date ? value.getTime() : Date.parse(String(value));
}

function compareDate(left: unknown, right: unknown): number {
  return compareAfterNil(left, right, (l, r) => {
    const lt = toTime(l);
    const rt = toTime(r);

    return Number.isFinite(lt) && Number.isFinite(rt)
      ? lt - rt
      : compareString(l, r);
  });
}

function compareBoolean(left: unknown, right: unknown): number {
  return compareAfterNil(left, right, (l, r) =>
    typeof l === 'boolean' && typeof r === 'boolean'
      ? Number(l) - Number(r)
      : compareString(l, r)
  );
}

const SORT_COMPARERS: Record<
  DataTableSortType,
  (left: unknown, right: unknown) => number
> = {
  string: compareString,
  number: compareNumber,
  date: compareDate,
  boolean: compareBoolean
};

function looksLikeDateValue(value: unknown): boolean {
  return (
    value instanceof Date ||
    (typeof value === 'string' &&
      /^\d{4}-\d{2}-\d{2}/.test(value) &&
      Number.isFinite(Date.parse(value)))
  );
}

function inferSortType(left: unknown, right: unknown): DataTableSortType {
  const sample = isNil(left) ? right : left;
  if (typeof sample === 'number') return 'number';
  if (typeof sample === 'boolean') return 'boolean';
  if (looksLikeDateValue(sample)) return 'date';

  return 'string';
}

function getRowSortValue<TData>(
  row: Row<TData>,
  columnId: string,
  sortField?: string
): unknown {
  if (sortField && isRecord(row.original) && sortField in row.original) {
    return row.original[sortField];
  }

  return row.getValue(columnId);
}

function resolveSortType<TData>(
  row: Row<TData>,
  columnId: string,
  left: unknown,
  right: unknown,
  type?: DataTableSortType
): DataTableSortType {
  return (
    type ??
    row.getAllCells().find((cell) => cell.column.id === columnId)?.column
      .columnDef.meta?.sortType ??
    inferSortType(left, right)
  );
}

function getDataTableSortingFn<TData>(
  type?: DataTableSortType,
  sortField?: string
): SortingFn<TData> {
  return (leftRow, rightRow, columnId) => {
    const left = getRowSortValue(leftRow, columnId, sortField);
    const right = getRowSortValue(rightRow, columnId, sortField);
    const resolvedType = resolveSortType(
      leftRow,
      columnId,
      left,
      right,
      type
    );

    return SORT_COMPARERS[resolvedType](left, right);
  };
}

export function getTableSortParams<T extends string>(
  sorting: SortingState,
  columnMapping: ColumnSortMapping<T>
): TableSortParams<T> {
  const sort = sorting[0];
  const { field: mappedField } = sort
    ? resolveColumnSort(columnMapping[sort.id])
    : {};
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

    const { field, type } = resolveColumnSort(mapping?.[id]);
    const sortingFn =
      col.sortingFn ??
      getDataTableSortingFn<TData>(col.meta?.sortType ?? type, field);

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
