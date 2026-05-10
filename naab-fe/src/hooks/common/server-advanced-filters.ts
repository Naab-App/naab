import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { FilterFieldDefinition } from '@/@types/common/advanced-filters';
import {
  type AdvancedFiltersResultHook,
  useAdvancedFilters
} from '@/hooks/common/advanced-filters';
import { serializeFilterForBackend } from '@/utils/common/filter-serializer';
import {
  decodeFiltersFromUrl,
  encodeFiltersToUrl
} from '@/utils/common/filter-url';

export interface ServerAdvancedFilterPropsHook {
  fields: FilterFieldDefinition[];
  feature?: string;
  initialFilterParam?: string;
  onFiltersChange?: (encoded: string | undefined) => void;
  savedFilterContext?: Record<string, unknown>;
  onSavedFilterContextLoad?: (context: Record<string, unknown>) => void;
}

export interface ServerAdvancedFilterResultHook {
  advancedFilters: AdvancedFiltersResultHook;
  serializedFilter: string | undefined;
}

export function useServerAdvancedFilters(
  props: ServerAdvancedFilterPropsHook
): ServerAdvancedFilterResultHook {
  const initialRoot = useMemo(() => {
    if (!props.initialFilterParam) return undefined;

    return decodeFiltersFromUrl(props.initialFilterParam) ?? undefined;
  }, []);

  const initialBackendFilter = useMemo(() => {
    if (!initialRoot || initialRoot.items.length === 0) return undefined;

    return serializeFilterForBackend(initialRoot);
  }, [initialRoot]);

  const [serializedFilter, setSerializedFilter] = useState<string | undefined>(
    initialBackendFilter
  );

  const onFiltersChangeRef = useRef(props.onFiltersChange);
  onFiltersChangeRef.current = props.onFiltersChange;

  const handleApply = useCallback((filter: string | undefined) => {
    setSerializedFilter(filter);
  }, []);

  const advancedFilters = useAdvancedFilters({
    fields: props.fields,
    feature: props.feature,
    initialRoot,
    onApply: handleApply,
    savedFilterContext: props.savedFilterContext,
    onSavedFilterContextLoad: props.onSavedFilterContextLoad
  });

  const prevEncodedRef = useRef<string | undefined>(props.initialFilterParam);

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
