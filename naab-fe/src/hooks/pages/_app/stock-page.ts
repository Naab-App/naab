import { useMemo } from 'react';
import {
  type GetStockItemsQueryParams,
  type StockSortBy,
  hooks as stockHooks,
  stockListPageQuery
} from '@/lib/convex/data/stock';
import { useSearch } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { getStockFilterFields } from '@/constants/pages/_app/stock/filter-fields';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useTablePageQuery } from '@/hooks/common/table-page-query';
import { useUrlHighlight } from '@/hooks/common/url-highlight';
import { type StockStatusTab, useStock } from '@/hooks/pages/_app/stock';
import { useRestockDialog } from '@/hooks/pages/_app/stock/restock-dialog';
import { useStockFilters } from '@/hooks/pages/_app/stock/stock-filters';

const COLUMN_SORT_MAPPING: ColumnSortMapping<StockSortBy> = {
  name: 'name',
  quantity: { field: 'quantity', type: 'number' },
  assetValue: { field: 'assetValue', type: 'number' },
  status: { field: 'quantity', type: 'number' }
};

const DEFAULT_TAB_FILTER: StockStatusTab = 'all';

function stockTabToParams(
  tab: StockStatusTab
): Partial<GetStockItemsQueryParams> {
  if (tab !== 'all') {
    return { status: tab as GetStockItemsQueryParams['status'] };
  }

  return {};
}

export type StockPageResultHook = ReturnType<typeof useStockPage>;

export function useStockPage() {
  const { t } = useTranslation();
  const { tab, filters, highlightId } = useSearch({
    from: '/_app/stock'
  });
  const tabFilter = (tab ?? DEFAULT_TAB_FILTER) as StockStatusTab;
  const filterFields = useMemo(() => getStockFilterFields(t), [t]);
  const restockDialog = useRestockDialog();
  const stockFilters = useStockFilters();
  const stockCatalogQuery = stockHooks.useGetStockItems({ limit: 1 });

  const tablePage = useTablePageQuery({
    route: { to: '/stock' },
    defaultTab: DEFAULT_TAB_FILTER,
    currentTab: tabFilter,
    currentFilters: filters,
    filterFields,
    feature: 'stock',
    columnSortMapping: COLUMN_SORT_MAPPING,
    query: stockListPageQuery,
    tabToParams: stockTabToParams,
    sourceQueryParams: { limit: 1 },
    extraParams: stockFilters.branchIdForConvexList
      ? { branchId: stockFilters.branchIdForConvexList }
      : undefined
  });

  const stock = useStock({
    stockData: tablePage.data,
    isStockCatalogEmpty:
      stockCatalogQuery.data !== undefined &&
      stockCatalogQuery.data.meta.total === 0,
    isLoading: tablePage.isLoading,
    isFetching: tablePage.isFetching,
    onRestockClick: (item) =>
      restockDialog.handleOpenWithItem(
        {
          id: item.id,
          name: item.name,
          assetValue: Number(item.assetValue) || 0
        },
        stockFilters.restockTargetBranchId
      ),
    tabFilter,
    onTabFilterChange: tablePage.onTabFilterChange
  });

  const highlight = useUrlHighlight({ to: '/stock', highlightId });

  return {
    stock,
    stockFilters,
    advancedFilters: tablePage.advancedFilters,
    onSearchChange: tablePage.onSearchChange,
    isSourceEmpty:
      tablePage.isSourceEmpty ??
      (stockCatalogQuery.data !== undefined &&
        stockCatalogQuery.data.meta.total === 0),
    tableSort: tablePage.tableSort,
    serverPagination: tablePage.serverPagination,
    highlightedRowId: highlight.highlightedRowId,
    onHighlightHandled: highlight.onHighlightHandled,
    restockDialog
  };
}
