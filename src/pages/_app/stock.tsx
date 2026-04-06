import { useCallback, useMemo, useState } from 'react';
import { api } from '@/api';
import type { GetStockItemsQueryParams, StockSortBy } from '@/api/stock/types';
import { keepPreviousData, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { RestockDialog } from '@/components/dialogts/pages/_app/stock/restock-dialog/restock-dialog';
import { StockTable } from '@/components/pages/_app/stock/stock-table/stock-table';
import { PERMISSIONS } from '@/constants/core/permissions';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useServerSort } from '@/hooks/common/sorting';
import { usePermissions } from '@/hooks/common/use-permissions';
import { useResolvedPaginatedQueryData } from '@/hooks/common/use-resolved-paginated-query-data';
import { useServerAdvancedFilters } from '@/hooks/common/use-server-advanced-filters';
import { useStock } from '@/hooks/pages/_app/stock';
import { useStockFilterFields } from '@/hooks/pages/_app/stock/filter-fields';
import { useRestockDialog } from '@/hooks/pages/_app/stock/restock-dialog';
import { useStockFilters } from '@/hooks/pages/_app/stock/stock-filters';

const COLUMN_SORT_MAPPING: ColumnSortMapping<StockSortBy> = {
  name: 'name',
  category: 'category',
  sku: 'sku',
  vendor: 'vendor',
  quantity: 'quantity',
  assetValue: 'assetValue',
  status: 'quantity'
};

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

export function StockPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { hasPermission } = usePermissions();
  const canReadStock = hasPermission(PERMISSIONS.STOCK_READ);
  const { tab, category, vendor, branchId, filters, highlightId } = useSearch({
    from: '/_app/stock'
  });
  const tabFilter = tab ?? 'all';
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

  const stockItemsQuery = api.stock.hooks.useGetStockItems(queryParams, {
    enabled: canReadStock,
    placeholderData: keepPreviousData
  });

  const resolvedStockData = useResolvedPaginatedQueryData(
    stockItemsQuery.data,
    stockItemsQuery.isFetching,
    canReadStock
  );

  const prefetchTabData = useCallback(
    async (value: string) => {
      if (!canReadStock) return;
      await queryClient.ensureQueryData(
        api.stock.queryOptions.list(
          buildStockQueryParams(
            value,
            stockFilters.selectedBranchId,
            undefined,
            undefined
          )
        )
      );
    },
    [canReadStock, queryClient, stockFilters.selectedBranchId]
  );

  const stock = useStock({
    stockData: resolvedStockData,
    isLoading: stockItemsQuery.isLoading,
    isFetching: stockItemsQuery.isFetching,
    onRestockClick: (item) =>
      restockDialog.handleOpenWithItem(
        {
          id: item.id,
          name: item.name,
          assetValue: Number(item.assetValue) || 0
        },
        stockFilters.selectedBranchId
      )
  });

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

  return (
    <>
      <StockTable
        stock={stock}
        stockFilters={stockFilters}
        advancedFilters={serverFilters.advancedFilters}
        onSearchChange={setSearch}
        serverSort={serverSort}
        highlightedRowId={highlightId}
        onHighlightHandled={handleHighlightHandled}
        onTabPrefetch={prefetchTabData}
      />
      <RestockDialog restockDialog={restockDialog} />
    </>
  );
}
