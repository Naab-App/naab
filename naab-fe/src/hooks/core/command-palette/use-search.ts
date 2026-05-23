import { type MutableRefObject, useMemo } from 'react';
import type { CommandPaletteLevelState } from '@/@types/core/command-palette';
import type { CommandPaletteUnifiedEntitySearchQueryParams } from '@/lib/convex/data/command-palette';
import { commandPalette } from '@/lib/convex/data/command-palette';
import type { CommandPaletteUnifiedEntitySearchResponse } from '@/lib/convex/data/command-palette/types';
import {
  type GetInvoicesQueryParams,
  type InvoiceListResponse,
  hooks as invoiceHooks
} from '@/lib/convex/data/invoices';
import { useDebounce } from '@/hooks/common/debounce';
import { SEARCH_INPUT_DEBOUNCE_MS } from '@/constants/common/search';
import {
  DRILLDOWN_SEARCH_LIMIT,
  ENTITY_SEARCH_BUCKETS,
  GLOBAL_SEARCH_LIMIT,
  MIN_SEARCH_LENGTH
} from '@/hooks/core/command-palette/constants';
import {
  getLevelSearchValue,
  useDebouncedLevelSearch
} from '@/hooks/core/command-palette/helpers';

interface UseCommandPaletteSearchOptions {
  currentLevel: CommandPaletteLevelState;
  initialAutoOpenQuery?: string;
  autoOpenBypassConsumedRef: MutableRefObject<boolean>;
}

export function useCommandPaletteSearch(options: UseCommandPaletteSearchOptions) {
  const { currentLevel, initialAutoOpenQuery, autoOpenBypassConsumedRef } =
    options;

  const { value: patientsSearchValue, debounced: debouncedPatientsSearch } =
    useDebouncedLevelSearch(currentLevel, (level) =>
      getLevelSearchValue(level, 'patients')
    );
  const { value: staffSearchValue, debounced: debouncedStaffSearch } =
    useDebouncedLevelSearch(currentLevel, (level) =>
      getLevelSearchValue(level, 'staff')
    );
  const { value: salesSearchValue, debounced: debouncedSalesSearch } =
    useDebouncedLevelSearch(currentLevel, (level) =>
      getLevelSearchValue(level, 'sales')
    );
  const { value: entityListSearchValue, debounced: debouncedEntityListSearch } =
    useDebouncedLevelSearch(currentLevel, (level) =>
      level.type === 'entityList' ? getLevelSearchValue(level, 'entityList') : ''
    );

  const rootSearchValue = getLevelSearchValue(currentLevel, 'root');
  const shouldBypassAutoOpenRootDebounce =
    currentLevel.type === 'root' &&
    !!initialAutoOpenQuery &&
    !autoOpenBypassConsumedRef.current;
  const debouncedRootSearch = useDebounce(
    rootSearchValue,
    shouldBypassAutoOpenRootDebounce ? 0 : SEARCH_INPUT_DEBOUNCE_MS
  );
  const effectiveRootSearch = shouldBypassAutoOpenRootDebounce
    ? rootSearchValue
    : debouncedRootSearch;
  const shouldGlobalSearch =
    effectiveRootSearch.length >= MIN_SEARCH_LENGTH &&
    (currentLevel.type !== 'root' ||
      rootSearchValue.length >= MIN_SEARCH_LENGTH);
  const isRootSearchInSync = rootSearchValue === effectiveRootSearch;
  const canShowGlobalSearch =
    rootSearchValue.length >= MIN_SEARCH_LENGTH &&
    shouldGlobalSearch &&
    isRootSearchInSync;

  const entityListBucket =
    currentLevel.type === 'entityList'
      ? ENTITY_SEARCH_BUCKETS[currentLevel.entityType]
      : undefined;

  const unifiedSearchParams = useMemo<
    CommandPaletteUnifiedEntitySearchQueryParams | undefined
  >(() => {
    switch (currentLevel.type) {
      case 'root':
        return canShowGlobalSearch
          ? {
              search: effectiveRootSearch,
              limitPerGroup: GLOBAL_SEARCH_LIMIT
            }
          : undefined;
      case 'patients':
        return {
          search: debouncedPatientsSearch,
          limitPerGroup: DRILLDOWN_SEARCH_LIMIT,
          buckets: ['patients']
        };
      case 'staff':
        return {
          search: debouncedStaffSearch,
          limitPerGroup: DRILLDOWN_SEARCH_LIMIT,
          buckets: ['staff']
        };
      case 'entityList':
        return entityListBucket
          ? {
              search: debouncedEntityListSearch,
              limitPerGroup: DRILLDOWN_SEARCH_LIMIT,
              buckets: [entityListBucket]
            }
          : undefined;
      default:
        return undefined;
    }
  }, [
    canShowGlobalSearch,
    currentLevel.type,
    debouncedEntityListSearch,
    debouncedPatientsSearch,
    debouncedStaffSearch,
    effectiveRootSearch,
    entityListBucket
  ]);

  const unifiedSearch = commandPalette.useGetUnifiedEntitySearch(
    unifiedSearchParams,
    { enabled: !!unifiedSearchParams }
  );
  const unifiedData = unifiedSearch.data as
    | CommandPaletteUnifiedEntitySearchResponse
    | undefined;

  const salesInvoiceQueryParams = useMemo<GetInvoicesQueryParams | undefined>(
    () => {
      if (currentLevel.type !== 'sales') return undefined;

      return {
        limit: DRILLDOWN_SEARCH_LIMIT,
        ...(debouncedSalesSearch ? { search: debouncedSalesSearch } : {})
      };
    },
    [currentLevel.type, debouncedSalesSearch]
  );

  const salesInvoicesQuery = invoiceHooks.useGetInvoices(
    salesInvoiceQueryParams,
    { enabled: currentLevel.type === 'sales' }
  );

  const isUnifiedSearchLoading =
    !!unifiedSearchParams && unifiedSearch.isFetching;
  const isSalesInvoicesLoading =
    currentLevel.type === 'sales' && salesInvoicesQuery.isFetching;
  const isUnifiedSearchVisible =
    canShowGlobalSearch ||
    currentLevel.type === 'patients' ||
    currentLevel.type === 'staff' ||
    currentLevel.type === 'entityList';
  const isFetchingVisibleResults =
    (isUnifiedSearchLoading && isUnifiedSearchVisible) ||
    isSalesInvoicesLoading;
  const isSearchTransitioning =
    (currentLevel.type === 'root' &&
      rootSearchValue !== effectiveRootSearch &&
      rootSearchValue.length > 0) ||
    (currentLevel.type === 'patients' &&
      patientsSearchValue !== debouncedPatientsSearch) ||
    (currentLevel.type === 'staff' &&
      staffSearchValue !== debouncedStaffSearch) ||
    (currentLevel.type === 'sales' &&
      salesSearchValue !== debouncedSalesSearch) ||
    (currentLevel.type === 'entityList' &&
      entityListSearchValue !== debouncedEntityListSearch);
  const isWaitingForSearchData =
    (isUnifiedSearchLoading && unifiedSearch.data === undefined) ||
    (isSalesInvoicesLoading && salesInvoicesQuery.data === undefined);

  const salesInvoicesData = salesInvoicesQuery.data as
    | InvoiceListResponse
    | undefined;

  return {
    unifiedData,
    salesInvoicesData,
    canShowGlobalSearch,
    entityListBucket,
    isFetchingVisibleResults,
    isSearchTransitioning,
    isWaitingForSearchData
  };
}
