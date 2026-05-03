import { useCallback, useMemo } from 'react';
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
  advancedFilterData: ((data: TData[]) => TData[]) | undefined;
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
  const hasAppliedFilters =
    isActive && appliedRoot.items.length > 0 && resolvedFilterFields.length > 0;

  const advancedFilterData = useCallback(
    (nextData: TData[]) => {
      if (!hasAppliedFilters) {
        return nextData;
      }

      return advancedFilters.filterData(nextData);
    },
    [advancedFilters, hasAppliedFilters]
  );
  const filteredData = useMemo(
    () => advancedFilterData(data),
    [advancedFilterData, data]
  );

  return {
    data: filteredData,
    advancedFilterData,
    advancedFilters:
      resolvedFilterFields.length > 0 ? advancedFilters : undefined
  };
}
