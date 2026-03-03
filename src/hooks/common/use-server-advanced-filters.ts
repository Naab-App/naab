import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { FilterFieldDefinition } from '@/@types/common/advanced-filters';
import {
  type UseAdvancedFiltersReturn,
  useAdvancedFilters
} from '@/hooks/common/use-advanced-filters';
import {
  decodeFiltersFromUrl,
  encodeFiltersToUrl
} from '@/utils/common/filter-url';
import { serializeFilterForBackend } from '@/utils/common/filter-serializer';

interface UseServerAdvancedFiltersOptions {
  fields: FilterFieldDefinition[];
  feature?: string;
  initialFilterParam?: string;
  onFiltersChange?: (encoded: string | undefined) => void;
}

interface UseServerAdvancedFiltersResult {
  advancedFilters: UseAdvancedFiltersReturn;
  serializedFilter: string | undefined;
}

export function useServerAdvancedFilters(
  options: UseServerAdvancedFiltersOptions
): UseServerAdvancedFiltersResult {
  const initialRoot = useMemo(() => {
    if (!options.initialFilterParam) return undefined;

    return decodeFiltersFromUrl(options.initialFilterParam) ?? undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const initialBackendFilter = useMemo(() => {
    if (!initialRoot || initialRoot.items.length === 0) return undefined;

    return serializeFilterForBackend(initialRoot);
  }, [initialRoot]);

  const [serializedFilter, setSerializedFilter] = useState<
    string | undefined
  >(initialBackendFilter);

  const onFiltersChangeRef = useRef(options.onFiltersChange);
  onFiltersChangeRef.current = options.onFiltersChange;

  const handleApply = useCallback((filter: string | undefined) => {
    setSerializedFilter(filter);
  }, []);

  const advancedFilters = useAdvancedFilters({
    fields: options.fields,
    feature: options.feature,
    initialRoot,
    onApply: handleApply
  });

  const prevEncodedRef = useRef<string | undefined>(
    options.initialFilterParam
  );

  useEffect(() => {
    const snapshot = advancedFilters.getSnapshot();
    const nextEncoded = snapshot.isActive
      ? encodeFiltersToUrl(snapshot.appliedRoot)
      : undefined;

    if (nextEncoded !== prevEncodedRef.current) {
      prevEncodedRef.current = nextEncoded;
      onFiltersChangeRef.current?.(nextEncoded);
    }
  });

  return {
    advancedFilters,
    serializedFilter
  };
}
