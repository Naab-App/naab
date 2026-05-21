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

interface ServerAdvancedFilterPropsHook {
  fields: FilterFieldDefinition[];
  feature?: string;
  initialFilterParam?: string;
  onFiltersChange?: (encoded: string | undefined) => void;
  savedFilterContext?: Record<string, unknown>;
  onSavedFilterContextLoad?: (context: Record<string, unknown>) => void;
}

interface ServerAdvancedFilterResultHook {
  advancedFilters: AdvancedFiltersResultHook;
  serializedFilter: string | undefined;
}

export function useServerAdvancedFilters(
  props: ServerAdvancedFilterPropsHook
): ServerAdvancedFilterResultHook {
  const { initialRoot, initialBackendFilter } = useMemo(() => {
    const root = props.initialFilterParam
      ? (decodeFiltersFromUrl(props.initialFilterParam) ?? undefined)
      : undefined;

    return {
      initialRoot: root,
      initialBackendFilter: root?.items.length
        ? serializeFilterForBackend(root)
        : undefined
    };
  }, []);

  const [serializedFilter, setSerializedFilter] =
    useState(initialBackendFilter);
  const onFiltersChangeRef = useRef(props.onFiltersChange);
  onFiltersChangeRef.current = props.onFiltersChange;

  const advancedFilters = useAdvancedFilters({
    fields: props.fields,
    feature: props.feature,
    initialRoot,
    onApply: setSerializedFilter,
    savedFilterContext: props.savedFilterContext,
    onSavedFilterContextLoad: props.onSavedFilterContextLoad
  });

  const prevEncodedRef = useRef(props.initialFilterParam);

  const syncEncodedFiltersToUrl = useCallback(() => {
    const { isActive, appliedRoot } = advancedFilters.getSnapshot();
    const nextEncoded = isActive ? encodeFiltersToUrl(appliedRoot) : undefined;

    if (nextEncoded !== prevEncodedRef.current) {
      prevEncodedRef.current = nextEncoded;
      onFiltersChangeRef.current?.(nextEncoded);
    }
  }, [advancedFilters]);

  useEffect(() => {
    syncEncodedFiltersToUrl();

    return advancedFilters.subscribe(syncEncodedFiltersToUrl);
  }, [advancedFilters, syncEncodedFiltersToUrl]);

  return { advancedFilters, serializedFilter };
}
