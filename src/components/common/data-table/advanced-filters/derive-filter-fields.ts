import type {
  FilterFieldDefinition,
  FilterFieldOption,
  FilterFieldType
} from '@/@types/common/advanced-filters';
import type { ColumnDef } from '@tanstack/react-table';

interface ColumnFilterMeta {
  filterable?: boolean;
  filterType?: FilterFieldType;
  filterLabel?: string;
  filterOptions?: FilterFieldOption[];
}

const EXCLUDED_COLUMN_IDS = new Set(['actions', 'select', 'expand', 'drag']);

function getColumnAccessorKey<TData, TValue>(
  column: ColumnDef<TData, TValue>
): string | undefined {
  if ('accessorKey' in column && typeof column.accessorKey === 'string') {
    return column.accessorKey;
  }

  return undefined;
}

function getColumnId<TData, TValue>(
  column: ColumnDef<TData, TValue>
): string | undefined {
  const accessorKey = getColumnAccessorKey(column);
  if (accessorKey) return accessorKey;
  if ('id' in column && typeof column.id === 'string') return column.id;

  return undefined;
}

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

function findFirstNonNullValue<TData>(
  data: TData[],
  fieldId: string
): unknown | undefined {
  for (const row of data) {
    const value = (row as Record<string, unknown>)[fieldId];
    if (value != null) return value;
  }

  return undefined;
}

function isSimpleAccessor<TData, TValue>(
  column: ColumnDef<TData, TValue>
): boolean {
  const key = getColumnAccessorKey(column);
  if (!key) return false;

  return !key.includes('.');
}

export function deriveFilterFields<TData, TValue>(
  columns: ColumnDef<TData, TValue>[],
  data: TData[]
): FilterFieldDefinition[] {
  const fields: FilterFieldDefinition[] = [];

  for (const column of columns) {
    const colId = getColumnId(column);
    if (!colId) continue;
    if (EXCLUDED_COLUMN_IDS.has(colId)) continue;

    const meta = (column.meta ?? {}) as ColumnFilterMeta;

    if (meta.filterable === false) continue;

    if (!isSimpleAccessor(column) && !meta.filterType) continue;

    const label = meta.filterLabel ?? getColumnLabel(column, colId);
    const fieldId = getColumnAccessorKey(column) ?? colId;

    if (meta.filterType) {
      const field: FilterFieldDefinition = {
        id: fieldId,
        label,
        type: meta.filterType
      };
      if (meta.filterOptions) {
        field.options = meta.filterOptions;
      }
      fields.push(field);
      continue;
    }

    const sampleValue = findFirstNonNullValue(data, fieldId);
    const inferredType = inferFieldType(sampleValue);

    if (!inferredType) continue;

    if (inferredType === 'string' || inferredType === 'number' || inferredType === 'boolean') {
      fields.push({ id: fieldId, label, type: inferredType });
    }
  }

  return fields;
}
