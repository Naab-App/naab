import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FilterFieldDefinition } from '@/@types/common/advanced-filters';
import type { ColumnDef } from '@tanstack/react-table';
import { deriveFilterFields } from '@/components/common/data-table/advanced-filters/derive-filter-fields';
import {
  type AdvancedFiltersResultHook,
  useAdvancedFilters,
  useAdvancedFiltersSelector
} from '@/hooks/common/advanced-filters';

interface TableAdvancedFiltersResultHook<TData> {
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
  const inferredFilterFields = useMemo(
    () => filterFields ?? deriveFilterFields(columns, data),
    [filterFields, columns, data]
  );
  const [retainedInferredFilterFields, setRetainedInferredFilterFields] =
    useState<FilterFieldDefinition[]>([]);
  const resolvedFilterFields =
    filterFields ??
    (inferredFilterFields.length > 0
      ? inferredFilterFields
      : retainedInferredFilterFields);

  useEffect(() => {
    if (!filterFields && inferredFilterFields.length > 0) {
      setRetainedInferredFilterFields(inferredFilterFields);
    }
  }, [filterFields, inferredFilterFields]);

  const advancedFilters = useAdvancedFilters({
    fields: resolvedFilterFields,
    feature
  });
  const hasResolvedFields = resolvedFilterFields.length > 0;
  const filtersApplied = useAdvancedFiltersSelector(
    advancedFilters,
    (snapshot) => snapshot.isActive && snapshot.appliedRoot.items.length > 0
  );
  const hasAppliedFilters = filtersApplied && hasResolvedFields;
  const advancedFilterData = useCallback(
    (nextData: TData[]) =>
      hasAppliedFilters ? advancedFilters.filterData(nextData) : nextData,
    [advancedFilters, hasAppliedFilters]
  );
  const filteredData = useMemo(
    () => advancedFilterData(data),
    [advancedFilterData, data]
  );

  return {
    data: filteredData,
    advancedFilterData,
    advancedFilters: hasResolvedFields ? advancedFilters : undefined
  };
}
