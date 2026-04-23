import { useMemo } from 'react';
import type { FilterFieldDefinition } from '@/@types/common/advanced-filters';
import type { ColumnDef } from '@tanstack/react-table';
import { deriveFilterFields } from '@/components/common/data-table/advanced-filters/derive-filter-fields';
import {
  type AdvancedFiltersResultHook,
  useAdvancedFilters,
  useAdvancedFiltersSelector
} from '@/hooks/common/advanced-filters';

export interface TableAdvancedFiltersResultHook<TData> {
  data: TData[];
  advancedFilters: AdvancedFiltersResultHook | undefined;
}

export function useTableAdvancedFilters<TData, TValue = unknown>(
  columns: ColumnDef<TData, TValue>[],
  data: TData[],
  filterFields?: FilterFieldDefinition[],
  feature?: string
): TableAdvancedFiltersResultHook<TData> {
  const resolvedFilterFields = useMemo(
    () => filterFields ?? deriveFilterFields(columns, data),
    [filterFields, columns, data]
  );

  const advancedFilters = useAdvancedFilters({
    fields: resolvedFilterFields,
    feature
  });
  const isActive = useAdvancedFiltersSelector(
    advancedFilters,
    (snapshot) => snapshot.isActive
  );
  const appliedRoot = useAdvancedFiltersSelector(
    advancedFilters,
    (snapshot) => snapshot.appliedRoot
  );

  const filteredData = useMemo(() => {
    if (
      !isActive ||
      appliedRoot.items.length === 0 ||
      resolvedFilterFields.length === 0
    ) {
      return data;
    }

    return advancedFilters.filterData(data);
  }, [
    isActive,
    appliedRoot,
    advancedFilters,
    data,
    resolvedFilterFields.length
  ]);

  return {
    data: filteredData,
    advancedFilters:
      resolvedFilterFields.length > 0 ? advancedFilters : undefined
  };
}
