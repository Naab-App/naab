import { useMemo, type MutableRefObject } from 'react';
import type { CommandPaletteLevelState } from '@/@types/core/command-palette';
import { SEARCH_INPUT_DEBOUNCE_MS } from '@/constants/common/search';
import { useDebounce } from '@/hooks/common/debounce';
import {
  MIN_SEARCH_LENGTH,
  ENTITY_SEARCH_BUCKETS
} from '@/hooks/core/command-palette/constants';
import {
  getLevelSearchValue,
  useDebouncedLevelSearch
} from '@/hooks/core/command-palette/helpers';
import { stripQuery } from '@/utils/core/command-palette/filter';

interface UseCommandPaletteSearchOptions {
  currentLevel: CommandPaletteLevelState;
  initialAutoOpenQuery: string | undefined;
  autoOpenBypassConsumedRef: MutableRefObject<boolean>;
}

export function useCommandPaletteSearch(options: UseCommandPaletteSearchOptions) {
  const { value: patientsSearchValue, debounced: debouncedPatientsSearch } =
    useDebouncedLevelSearch(options.currentLevel, (level) =>
      getLevelSearchValue(level, 'patients')
    );
  const { value: staffSearchValue, debounced: debouncedStaffSearch } =
    useDebouncedLevelSearch(options.currentLevel, (level) =>
      getLevelSearchValue(level, 'staff')
    );
  const { value: salesSearchValue, debounced: debouncedSalesSearch } =
    useDebouncedLevelSearch(options.currentLevel, (level) =>
      getLevelSearchValue(level, 'sales')
    );
  const { value: entityListSearchValue, debounced: debouncedEntityListSearch } =
    useDebouncedLevelSearch(options.currentLevel, (level) =>
      level.type === 'entityList' ? stripQuery(level.query) : ''
    );

  const rootSearchValue = getLevelSearchValue(options.currentLevel, 'root');
  const shouldBypassAutoOpenRootDebounce =
    options.currentLevel.type === 'root' &&
    !!options.initialAutoOpenQuery &&
    !options.autoOpenBypassConsumedRef.current;
  const debouncedRootSearch = useDebounce(
    rootSearchValue,
    shouldBypassAutoOpenRootDebounce ? 0 : SEARCH_INPUT_DEBOUNCE_MS
  );
  const effectiveRootSearch = shouldBypassAutoOpenRootDebounce
    ? rootSearchValue
    : debouncedRootSearch;
  const shouldGlobalSearch =
    effectiveRootSearch.length >= MIN_SEARCH_LENGTH &&
    (options.currentLevel.type !== 'root' ||
      rootSearchValue.length >= MIN_SEARCH_LENGTH);
  const isRootSearchInSync = rootSearchValue === effectiveRootSearch;
  const canShowGlobalSearch =
    rootSearchValue.length >= MIN_SEARCH_LENGTH &&
    shouldGlobalSearch &&
    isRootSearchInSync;

  const entityListBucket =
    options.currentLevel.type === 'entityList'
      ? ENTITY_SEARCH_BUCKETS[options.currentLevel.entityType]
      : undefined;

  const isSearchTransitioning =
    (options.currentLevel.type === 'root' &&
      rootSearchValue !== effectiveRootSearch &&
      rootSearchValue.length > 0) ||
    (options.currentLevel.type === 'patients' &&
      patientsSearchValue !== debouncedPatientsSearch) ||
    (options.currentLevel.type === 'staff' &&
      staffSearchValue !== debouncedStaffSearch) ||
    (options.currentLevel.type === 'sales' &&
      salesSearchValue !== debouncedSalesSearch) ||
    (options.currentLevel.type === 'entityList' &&
      entityListSearchValue !== debouncedEntityListSearch);

  const searchInputs = useMemo(
    () => ({
      debouncedPatientsSearch,
      debouncedStaffSearch,
      debouncedSalesSearch,
      debouncedEntityListSearch,
      effectiveRootSearch,
      canShowGlobalSearch,
      entityListBucket
    }),
    [
      canShowGlobalSearch,
      debouncedEntityListSearch,
      debouncedPatientsSearch,
      debouncedSalesSearch,
      debouncedStaffSearch,
      effectiveRootSearch,
      entityListBucket
    ]
  );

  return {
    ...searchInputs,
    isSearchTransitioning
  };
}
