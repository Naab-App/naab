import { useMemo } from 'react';
import type { FilterFieldDefinition } from '@/@types/common/advanced-filters';
import type { ColumnDef } from '@tanstack/react-table';
import { deriveFilterFields } from '@/components/common/data-table/advanced-filters/derive-filter-fields';

export function useTableFilterFields<TData, TValue = unknown>(
  columns: ColumnDef<TData, TValue>[]
): FilterFieldDefinition[] {
  return useMemo(() => deriveFilterFields(columns, []), [columns]);
}
