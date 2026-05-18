import { useCallback, useMemo, useState } from 'react';
import type { SortOrder } from '@naab/shared/listing';
import type {
  ColumnDef,
  Row,
  SortingFn,
  SortingState
} from '@tanstack/react-table';

export type { SortOrder } from '@naab/shared/listing';

export type DataTableSortType = 'string' | 'number' | 'date' | 'boolean';

export interface ColumnSortDefinition<TSortBy extends string = string> {
  field: TSortBy;
  type?: DataTableSortType;
}

export type ColumnSortMappingValue<TSortBy extends string = string> =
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

function getColumnSortField<TSortBy extends string>(
  value: ColumnSortMappingValue<TSortBy> | undefined
): TSortBy | undefined {
  if (!value) return undefined;

  return typeof value === 'string' ? value : value.field;
}

function getColumnSortType(
  value: ColumnSortMappingValue | undefined
): DataTableSortType | undefined {
  return typeof value === 'string' ? undefined : value?.type;
}

function isNil(value: unknown): boolean {
  return value === null || value === undefined || value === '';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object';
}

function compareNil(left: unknown, right: unknown): number | null {
  const leftNil = isNil(left);
  const rightNil = isNil(right);
  if (!leftNil && !rightNil) return null;
  if (leftNil && rightNil) return 0;

  return leftNil ? 1 : -1;
}

function compareString(left: unknown, right: unknown): number {
  const nilCompare = compareNil(left, right);
  if (nilCompare !== null) return nilCompare;

  return String(left).localeCompare(String(right), undefined, {
    numeric: true,
    sensitivity: 'base'
  });
}

function compareNumber(left: unknown, right: unknown): number {
  const nilCompare = compareNil(left, right);
  if (nilCompare !== null) return nilCompare;

  const leftNumber = Number(left);
  const rightNumber = Number(right);
  const leftValid = Number.isFinite(leftNumber);
  const rightValid = Number.isFinite(rightNumber);
  if (!leftValid || !rightValid) {
    return compareString(left, right);
  }

  return leftNumber - rightNumber;
}

function compareDate(left: unknown, right: unknown): number {
  const nilCompare = compareNil(left, right);
  if (nilCompare !== null) return nilCompare;

  const leftTime =
    left instanceof Date ? left.getTime() : Date.parse(String(left));
  const rightTime =
    right instanceof Date ? right.getTime() : Date.parse(String(right));
  const leftValid = Number.isFinite(leftTime);
  const rightValid = Number.isFinite(rightTime);
  if (!leftValid || !rightValid) {
    return compareString(left, right);
  }

  return leftTime - rightTime;
}

function compareBoolean(left: unknown, right: unknown): number {
  const nilCompare = compareNil(left, right);
  if (nilCompare !== null) return nilCompare;

  if (typeof left !== 'boolean' || typeof right !== 'boolean') {
    return compareString(left, right);
  }

  return Number(left) - Number(right);
}

function looksLikeDateValue(value: unknown): boolean {
  if (value instanceof Date) return true;
  if (typeof value !== 'string') return false;

  return /^\d{4}-\d{2}-\d{2}/.test(value) && Number.isFinite(Date.parse(value));
}

function inferSortType(left: unknown, right: unknown): DataTableSortType {
  const sample = !isNil(left) ? left : right;
  if (typeof sample === 'number') return 'number';
  if (typeof sample === 'boolean') return 'boolean';
  if (looksLikeDateValue(sample)) return 'date';

  return 'string';
}

function compareValues(
  left: unknown,
  right: unknown,
  type: DataTableSortType
): number {
  switch (type) {
    case 'number':
      return compareNumber(left, right);
    case 'date':
      return compareDate(left, right);
    case 'boolean':
      return compareBoolean(left, right);
    case 'string':
    default:
      return compareString(left, right);
  }
}

export function dataTableAutoSortingFn<TData>(
  leftRow: Row<TData>,
  rightRow: Row<TData>,
  columnId: string
): number {
  const left = leftRow.getValue(columnId);
  const right = rightRow.getValue(columnId);
  const type =
    leftRow.getAllCells().find((cell) => cell.column.id === columnId)?.column
      .columnDef.meta?.sortType ?? inferSortType(left, right);

  return compareValues(left, right, type);
}

export function getDataTableSortingFn<TData>(
  type?: DataTableSortType,
  sortField?: string
): SortingFn<TData> {
  if (!type && !sortField) {
    return dataTableAutoSortingFn;
  }

  return (leftRow, rightRow, columnId) => {
    const left = getRowSortValue(leftRow, columnId, sortField);
    const right = getRowSortValue(rightRow, columnId, sortField);

    return compareValues(left, right, type ?? inferSortType(left, right));
  };
}

function getRowSortValue<TData>(
  row: Row<TData>,
  columnId: string,
  sortField: string | undefined
): unknown {
  if (sortField && isRecord(row.original) && sortField in row.original) {
    return row.original[sortField];
  }

  return row.getValue(columnId);
}

export function getTableSortParams<T extends string>(
  sorting: SortingState,
  columnMapping: ColumnSortMapping<T>
): TableSortParams<T> {
  if (sorting.length === 0) return {};

  const [sort] = sorting;
  if (!sort) return {};

  const mappedField = getColumnSortField(columnMapping[sort.id]);
  if (!mappedField) return {};

  return {
    sortBy: mappedField,
    sortOrder: sort.desc ? 'desc' : 'asc'
  };
}

export function applyColumnSortMapping<TData, TValue>(
  columns: ColumnDef<TData, TValue>[],
  mapping?: ColumnSortMapping,
  clientSortedColumnIds: string[] = []
): ColumnDef<TData, TValue>[] {
  return columns.map((col) => {
    const id =
      ('accessorKey' in col && col.accessorKey
        ? String(col.accessorKey)
        : '') || ('id' in col && col.id ? col.id : '');

    if (!id || id === 'actions') return col;

    const isClientOnlySort = clientSortedColumnIds.includes(id);
    const sortDefinition = mapping?.[id];
    const sortField = getColumnSortField(sortDefinition);
    const sortingFn =
      col.sortingFn ??
      getDataTableSortingFn<TData>(
        col.meta?.sortType ?? getColumnSortType(sortDefinition),
        sortField
      );

    if (!isClientOnlySort && mapping && !sortDefinition) {
      return { ...col, enableSorting: false, sortingFn };
    }

    return { ...col, sortingFn };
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

  const onSortingChange = useCallback((next: SortingState) => {
    setSorting(next);
  }, []);

  return { sorting, sortParams, onSortingChange, columnSortMapping: mapping };
}
