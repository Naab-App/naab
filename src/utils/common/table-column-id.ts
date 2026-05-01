import type { ColumnDef } from '@tanstack/react-table';

export function getTableColumnAccessorKey<TData, TValue>(
  column: ColumnDef<TData, TValue>
): string | undefined {
  if ('accessorKey' in column && typeof column.accessorKey === 'string') {
    return column.accessorKey;
  }

  return undefined;
}

export function getTableColumnId<TData, TValue>(
  column: ColumnDef<TData, TValue>
): string | undefined {
  const accessorKey = getTableColumnAccessorKey(column);
  if (accessorKey) {
    return accessorKey;
  }
  if ('id' in column && typeof column.id === 'string') {
    return column.id;
  }

  return undefined;
}

export function getTableColumnIdOrEmpty<TData, TValue>(
  column: ColumnDef<TData, TValue>
): string {
  return getTableColumnId(column) ?? '';
}
