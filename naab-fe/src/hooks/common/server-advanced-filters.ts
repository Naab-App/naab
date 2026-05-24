import { useEffect, useRef, useState } from 'react';
import type { FilterFieldDefinition } from '@/@types/common/advanced-filters';
import {
  type AdvancedFiltersResultHook,
  useAdvancedFilters,
  useAdvancedFiltersSelector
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
  const [initialRoot] = useState(() =>
    props.initialFilterParam
      ? (decodeFiltersFromUrl(props.initialFilterParam) ?? undefined)
      : undefined
  );

  const advancedFilters = useAdvancedFilters({
    fields: props.fields,
    feature: props.feature,
    initialRoot,
    savedFilterContext: props.savedFilterContext,
    onSavedFilterContextLoad: props.onSavedFilterContextLoad
  });

  const serializedFilter = useAdvancedFiltersSelector(advancedFilters, (snapshot) =>
    snapshot.isActive
      ? serializeFilterForBackend(snapshot.appliedRoot)
      : undefined
  );

  const onFiltersChangeRef = useRef(props.onFiltersChange);
  onFiltersChangeRef.current = props.onFiltersChange;
  const prevEncodedRef = useRef(props.initialFilterParam);

  useEffect(() => {
    const syncEncodedFiltersToUrl = () => {
      const { isActive, appliedRoot } = advancedFilters.getSnapshot();
      const nextEncoded = isActive ? encodeFiltersToUrl(appliedRoot) : undefined;

      if (nextEncoded !== prevEncodedRef.current) {
        prevEncodedRef.current = nextEncoded;
        onFiltersChangeRef.current?.(nextEncoded);
      }
    };

    syncEncodedFiltersToUrl();

    return advancedFilters.subscribe(syncEncodedFiltersToUrl);
  }, [advancedFilters]);

  return { advancedFilters, serializedFilter };
}
