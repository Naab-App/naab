import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { GetStockItemsQueryParams, StockSortBy } from '@/lib/convex/api';
import { api as convexApi } from '@/lib/convex/api';
import { useSearch } from '@tanstack/react-router';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useTablePageQuery } from '@/hooks/common/table-page-query';
import { useUrlHighlight } from '@/hooks/common/url-highlight';
import { useRestockDialog } from '@/hooks/pages/_app/stock/restock-dialog';
import { useStockFilters } from '@/hooks/pages/_app/stock/stock-filters';
import { useStock, type StockStatusTab } from '@/hooks/pages/_app/stock';
import { getStockFilterFields } from '@/constants/pages/_app/stock/filter-fields';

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

  const tablePage = useTablePageQuery({
    route: { to: '/stock' },
    defaultTab: DEFAULT_TAB_FILTER,
    currentTab: tabFilter,
    currentFilters: filters,
    filterFields,
    feature: 'stock',
    columnSortMapping: COLUMN_SORT_MAPPING,
    query: convexApi.stockItems.listPageForActiveClinic,
    tabToParams: stockTabToParams,
    extraParams: stockFilters.selectedBranchId
      ? { branchId: stockFilters.selectedBranchId }
      : undefined
  });

  const stock = useStock({
    stockData: tablePage.data,
    isLoading: tablePage.isLoading,
    isFetching: tablePage.isFetching,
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
    onTabFilterChange: tablePage.onTabFilterChange
  });

  const highlight = useUrlHighlight({ to: '/stock', highlightId });

  return {
    stock,
    stockFilters,
    advancedFilters: tablePage.advancedFilters,
    onSearchChange: tablePage.onSearchChange,
    tableSort: tablePage.tableSort,
    highlightedRowId: highlight.highlightedRowId,
    onHighlightHandled: highlight.onHighlightHandled,
    restockDialog
  };
}
