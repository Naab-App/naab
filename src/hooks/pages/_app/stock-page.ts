import { useCallback, useMemo, useState } from 'react';
import type { GetStockItemsQueryParams, StockSortBy } from '@/lib/convex/api';
import { api as convexApi } from '@/lib/convex/api';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useQuery } from 'convex/react';
import { useRestockDialog } from '@/hooks/pages/_app/stock/restock-dialog';
import { useStockFilters } from '@/hooks/pages/_app/stock/stock-filters';
import { useResolvedPaginatedQueryData } from '@/hooks/common/resolved-paginated-query-data';
import { useServerAdvancedFilters } from '@/hooks/common/server-advanced-filters';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useServerSort } from '@/hooks/common/sorting';
import { useStock, type StockStatusTab } from '@/hooks/pages/_app/stock';
import { useStockFilterFields } from '@/hooks/pages/_app/stock/filter-fields';

const COLUMN_SORT_MAPPING: ColumnSortMapping<StockSortBy> = {
  name: 'name',
  category: 'category',
  sku: 'sku',
  vendor: 'vendor',
  quantity: 'quantity',
  assetValue: 'assetValue',
  status: 'quantity'
};

const DEFAULT_TAB_FILTER: StockStatusTab = 'all';

function buildStockQueryParams(
  tab: string,
  branchId: string | undefined,
  search: string | undefined,
  filter: string | undefined
): GetStockItemsQueryParams {
  const params: GetStockItemsQueryParams = {};
  if (branchId) params.branchId = branchId;
  if (tab !== 'all') params.status = tab as GetStockItemsQueryParams['status'];
  if (search) params.search = search;
  if (filter) params.filter = filter;

  return params;
}

export type UseStockPageReturn = ReturnType<typeof useStockPage>;

export function useStockPage() {
  const navigate = useNavigate();
  const { tab, category, vendor, branchId, filters, highlightId } = useSearch({
    from: '/_app/stock'
  });
  const tabFilter = (tab ?? DEFAULT_TAB_FILTER) as StockStatusTab;
  const [search, setSearch] = useState<string>('');
  const stockFilterFields = useStockFilterFields();
  const serverSort = useServerSort(COLUMN_SORT_MAPPING);

  const handleFiltersChange = useCallback(
    (encoded: string | undefined) => {
      navigate({
        from: '/stock',
        to: '/stock',
        search: (prev) => ({ ...prev, filters: encoded }),
        replace: true
      });
    },
    [navigate]
  );

  const serverFilters = useServerAdvancedFilters({
    fields: stockFilterFields,
    feature: 'stock',
    initialFilterParam: filters,
    onFiltersChange: handleFiltersChange
  });

  const restockDialog = useRestockDialog();
  const stockFilters = useStockFilters();

  const queryParams = useMemo(() => {
    const params = buildStockQueryParams(
      tabFilter,
      stockFilters.selectedBranchId,
      search || undefined,
      serverFilters.serializedFilter
    );
    if (serverSort.sortParams.sortBy) {
      params.sortBy = serverSort.sortParams.sortBy;
      params.sortOrder = serverSort.sortParams.sortOrder;
    }

    return Object.keys(params).length > 0 ? params : undefined;
  }, [
    tabFilter,
    stockFilters.selectedBranchId,
    search,
    serverFilters.serializedFilter,
    serverSort.sortParams
  ]);

  const stockItemsData = useQuery(
    convexApi.stockItems.listPageForActiveClinic,
    queryParams ?? {}
  );
  const isStockItemsLoading = stockItemsData === undefined;

  const resolvedStockData = useResolvedPaginatedQueryData(
    stockItemsData,
    isStockItemsLoading,
    true
  );

  const handleTabFilterChange = useCallback(
    (value: StockStatusTab) => {
      navigate({
        to: '/stock',
        search: (prev) => ({
          ...prev,
          tab: value === DEFAULT_TAB_FILTER ? undefined : value
        })
      });
    },
    [navigate]
  );

  const stock = useStock({
    stockData: resolvedStockData,
    isLoading: isStockItemsLoading,
    isFetching: isStockItemsLoading,
    onRestockClick: (item) =>
      restockDialog.handleOpenWithItem(
        {
          id: item.id,
          name: item.name,
          assetValue: Number(item.assetValue) || 0
        },
        stockFilters.selectedBranchId
      ),
    tabFilter,
    onTabFilterChange: handleTabFilterChange
  });

  const prefetchTabData = useCallback(async (value: string) => {
    void value;
  }, []);

  const handleHighlightHandled = useCallback(() => {
    navigate({
      to: '/stock',
      search: {
        tab,
        category,
        vendor,
        branchId,
        filters,
        highlightId: undefined
      },
      replace: true
    });
  }, [branchId, category, filters, navigate, tab, vendor]);

  return {
    stock,
    stockFilters,
    advancedFilters: serverFilters.advancedFilters,
    onSearchChange: setSearch,
    serverSort,
    highlightedRowId: highlightId,
    onHighlightHandled: handleHighlightHandled,
    onTabPrefetch: prefetchTabData,
    restockDialog
  };
}
