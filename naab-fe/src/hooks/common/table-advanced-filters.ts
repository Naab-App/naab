import { useCallback, useMemo, useRef } from 'react';
import type { FilterFieldDefinition } from '@/@types/common/advanced-filters';
import type { ColumnDef } from '@tanstack/react-table';
import { deriveFilterFields } from '@/components/common/data-table/advanced-filters/derive-filter-fields';
import {
  type AdvancedFiltersResultHook,
  useAdvancedFilters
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
  const retainedInferredRef = useRef<FilterFieldDefinition[]>([]);
  const inferredFilterFields = useMemo(
    () => deriveFilterFields(columns, data),
    [columns, data]
  );
  const resolvedFilterFields = useMemo(() => {
    if (filterFields) {
      return filterFields;
    }
    if (inferredFilterFields.length > 0) {
      retainedInferredRef.current = inferredFilterFields;
      return inferredFilterFields;
    }
    return retainedInferredRef.current;
  }, [filterFields, inferredFilterFields]);

  const hasResolvedFields = resolvedFilterFields.length > 0;
  const advancedFilters = useAdvancedFilters({
    fields: resolvedFilterFields,
    feature
  });
  const advancedFilterData = useCallback(
    (nextData: TData[]) =>
      hasResolvedFields ? advancedFilters.filterData(nextData) : nextData,
    [advancedFilters, hasResolvedFields]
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
