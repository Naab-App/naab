import { useMemo } from 'react';
import type { CommandPaletteLevelState } from '@/@types/core/command-palette';
import {
  type CommandPaletteUnifiedEntitySearchQueryParams,
  commandPalette
} from '@/lib/convex/data/command-palette';
import type { CommandPaletteUnifiedEntitySearchResponse } from '@/lib/convex/data/command-palette/types';
import {
  type GetInvoicesQueryParams,
  type InvoiceListItem,
  hooks as invoiceHooks
} from '@/lib/convex/data/invoices';
import type { InvoiceListResponse } from '@/lib/convex/data/invoices/types';
import {
  DRILLDOWN_SEARCH_LIMIT,
  GLOBAL_SEARCH_LIMIT
} from '@/hooks/core/command-palette/constants';
import type { EntitySearchBucket } from '@/hooks/core/command-palette/constants';

interface UseCommandPaletteDataOptions {
  currentLevel: CommandPaletteLevelState;
  canShowGlobalSearch: boolean;
  effectiveRootSearch: string;
  debouncedPatientsSearch: string;
  debouncedStaffSearch: string;
  debouncedSalesSearch: string;
  debouncedEntityListSearch: string;
  entityListBucket: EntitySearchBucket | undefined;
}

export function useCommandPaletteData(options: UseCommandPaletteDataOptions) {
  const unifiedSearchParams = useMemo<
    CommandPaletteUnifiedEntitySearchQueryParams | undefined
  >(() => {
    switch (options.currentLevel.type) {
      case 'root':
        return options.canShowGlobalSearch
          ? {
              search: options.effectiveRootSearch,
              limitPerGroup: GLOBAL_SEARCH_LIMIT
            }
          : undefined;
      case 'patients':
        return {
          search: options.debouncedPatientsSearch,
          limitPerGroup: DRILLDOWN_SEARCH_LIMIT,
          buckets: ['patients']
        };
      case 'staff':
        return {
          search: options.debouncedStaffSearch,
          limitPerGroup: DRILLDOWN_SEARCH_LIMIT,
          buckets: ['staff']
        };
      case 'entityList':
        return options.entityListBucket
          ? {
              search: options.debouncedEntityListSearch,
              limitPerGroup: DRILLDOWN_SEARCH_LIMIT,
              buckets: [options.entityListBucket]
            }
          : undefined;
      default:
        return undefined;
    }
  }, [
    options.canShowGlobalSearch,
    options.currentLevel,
    options.debouncedEntityListSearch,
    options.debouncedPatientsSearch,
    options.debouncedStaffSearch,
    options.effectiveRootSearch,
    options.entityListBucket
  ]);

  const unifiedSearch = commandPalette.useGetUnifiedEntitySearch(
    unifiedSearchParams,
    { enabled: !!unifiedSearchParams }
  );
  const unifiedData: CommandPaletteUnifiedEntitySearchResponse | undefined =
    unifiedSearch.data;

  const salesInvoiceQueryParams = useMemo<GetInvoicesQueryParams | undefined>(
    () => {
      if (options.currentLevel.type !== 'sales') {
        return undefined;
      }

      return {
        limit: DRILLDOWN_SEARCH_LIMIT,
        ...(options.debouncedSalesSearch
          ? { search: options.debouncedSalesSearch }
          : {})
      };
    },
    [options.currentLevel.type, options.debouncedSalesSearch]
  );

  const salesInvoicesQuery = invoiceHooks.useGetInvoices(
    salesInvoiceQueryParams,
    { enabled: options.currentLevel.type === 'sales' }
  );

  const salesInvoices: InvoiceListItem[] =
    options.currentLevel.type === 'sales'
      ? (salesInvoicesQuery.data?.data ?? [])
      : [];

  const isUnifiedSearchLoading =
    !!unifiedSearchParams && unifiedSearch.isFetching;
  const isSalesInvoicesLoading =
    options.currentLevel.type === 'sales' && salesInvoicesQuery.isFetching;
  const isGlobalSearchVisible = options.canShowGlobalSearch;
  const isUnifiedSearchVisible =
    isGlobalSearchVisible ||
    options.currentLevel.type === 'patients' ||
    options.currentLevel.type === 'staff' ||
    options.currentLevel.type === 'entityList';
  const isFetchingVisibleResults =
    (isUnifiedSearchLoading && isUnifiedSearchVisible) ||
    isSalesInvoicesLoading;
  const isWaitingForSearchData =
    (isUnifiedSearchLoading && unifiedSearch.data === undefined) ||
    (isSalesInvoicesLoading && salesInvoicesQuery.data === undefined);
  const isFetching = isUnifiedSearchLoading || isSalesInvoicesLoading;

  return {
    unifiedData,
    salesInvoices,
    isUnifiedSearchLoading,
    isSalesInvoicesLoading,
    isFetchingVisibleResults,
    isWaitingForSearchData,
    isFetching
  };
}
