import { useCallback, useState } from 'react';
import type { FilterFieldDefinition } from '@/@types/common/advanced-filters';
import {
  type UseAdvancedFiltersReturn,
  useAdvancedFilters
} from '@/hooks/common/use-advanced-filters';

interface UseServerAdvancedFiltersResult {
  advancedFilters: UseAdvancedFiltersReturn;
  serializedFilter: string | undefined;
}

export function useServerAdvancedFilters(
  fields: FilterFieldDefinition[],
  feature?: string
): UseServerAdvancedFiltersResult {
  const [serializedFilter, setSerializedFilter] = useState<
    string | undefined
  >();

  const handleApply = useCallback((filter: string | undefined) => {
    setSerializedFilter(filter);
  }, []);

  const advancedFilters = useAdvancedFilters({
    fields,
    feature,
    onApply: handleApply
  });

  return {
    advancedFilters,
    serializedFilter
  };
}
