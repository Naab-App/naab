import type {
  FilterFieldDefinition,
  FilterFieldType
} from '@/@types/common/advanced-filters';
import type { ColumnDef } from '@tanstack/react-table';
import {
  getTableColumnAccessorKey,
  getTableColumnId
} from '@/utils/common/table-column-id';

const EXCLUDED_COLUMN_IDS = new Set(['actions', 'select', 'expand', 'drag']);

function getColumnLabel<TData, TValue>(
  column: ColumnDef<TData, TValue>,
  fallbackId: string
): string {
  if (typeof column.header === 'string' && column.header.length > 0) {
    return column.header;
  }

  return humanizeId(fallbackId);
}

function humanizeId(id: string): string {
  return id
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[_-]/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function inferFieldType(value: unknown): FilterFieldType | null {
  if (value == null) return null;
  if (typeof value === 'boolean') return 'boolean';
  if (typeof value === 'number') return 'number';
  if (typeof value === 'string') return 'string';

  return null;
}

function firstRowValue<TData>(data: TData[], fieldId: string): unknown {
  for (const row of data) {
    const value = (row as Record<string, unknown>)[fieldId];
    if (value != null) return value;
  }

  return undefined;
}

export function deriveFilterFields<TData, TValue>(
  columns: ColumnDef<TData, TValue>[],
  data: TData[]
): FilterFieldDefinition[] {
  const fields: FilterFieldDefinition[] = [];

  for (const column of columns) {
    const colId = getTableColumnId(column);
    if (!colId || EXCLUDED_COLUMN_IDS.has(colId)) continue;

    const meta = column.meta;
    if (meta?.filterable === false) continue;

    const accessorKey = getTableColumnAccessorKey(column);
    const simpleAccessor =
      accessorKey != null && !accessorKey.includes('.');
    if (!simpleAccessor && !meta?.filterType && !meta?.filterFieldId) {
      continue;
    }

    const fieldId = meta?.filterFieldId ?? accessorKey ?? colId;
    const label = meta?.filterLabel ?? getColumnLabel(column, colId);
    const explicitType = meta?.filterType;
    const type =
      explicitType ??
      inferFieldType(firstRowValue(data, accessorKey ?? colId));
    if (!type) continue;

    const field: FilterFieldDefinition = { id: fieldId, label, type };
    if (explicitType) {
      if (meta?.filterOptions) field.options = meta.filterOptions;
      if (meta?.filterIcon) field.icon = meta.filterIcon;
    }
    fields.push(field);
  }

  return fields;
}
