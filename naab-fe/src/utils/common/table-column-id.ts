import type { ColumnDef } from '@tanstack/react-table';

function readStringColumnField<TData, TValue>(
  column: ColumnDef<TData, TValue>,
  field: 'accessorKey' | 'id'
): string | undefined {
  const value = column[field];
  return typeof value === 'string' ? value : undefined;
}

export function getTableColumnAccessorKey<TData, TValue>(
  column: ColumnDef<TData, TValue>
): string | undefined {
  return readStringColumnField(column, 'accessorKey');
}

export function getTableColumnId<TData, TValue>(
  column: ColumnDef<TData, TValue>
): string | undefined {
  return (
    getTableColumnAccessorKey(column) ?? readStringColumnField(column, 'id')
  );
}

export function getTableColumnIdOrEmpty<TData, TValue>(
  column: ColumnDef<TData, TValue>
): string {
  return getTableColumnId(column) ?? '';
}
