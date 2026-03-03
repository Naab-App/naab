import { useCallback, useMemo, useState } from 'react';
import { api } from '@/api';
import { createEmptyPaginatedResponse } from '@/api/common/api-helpers';
import type { GetStockItemsQueryParams } from '@/api/stock/types';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { RestockDialog } from '@/components/dialogts/pages/_app/stock/restock-dialog/restock-dialog';
import { StockTable } from '@/components/pages/_app/stock/stock-table/stock-table';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/use-permissions';
import { useServerAdvancedFilters } from '@/hooks/common/use-server-advanced-filters';
import { useStock } from '@/hooks/pages/_app/stock';
import { useStockFilterFields } from '@/hooks/pages/_app/stock/filter-fields';
import { useRestockDialog } from '@/hooks/pages/_app/stock/restock-dialog';
import { useStockFilters } from '@/hooks/pages/_app/stock/stock-filters';

function buildStockQueryParams(
  tab: string,
  branchId: string | undefined,
  search: string | undefined,
  filter: string | undefined
): GetStockItemsQueryParams | undefined {
  const params: GetStockItemsQueryParams = {};
  let hasParams = false;

  if (branchId) {
    params.branchId = branchId;
    hasParams = true;
  }
  if (tab !== 'all') {
    params.status = tab as GetStockItemsQueryParams['status'];
    hasParams = true;
  }
  if (search) {
    params.search = search;
    hasParams = true;
  }
  if (filter) {
    params.filter = filter;
    hasParams = true;
  }

  return hasParams ? params : undefined;
}

export function StockPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { hasPermission } = usePermissions();
  const canReadStock = hasPermission(PERMISSIONS.STOCK_READ);
  const { tab, filters } = useSearch({ from: '/_app/stock' });
  const tabFilter = tab ?? 'all';
  const [search, setSearch] = useState<string>('');
  const stockFilterFields = useStockFilterFields();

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

  const queryParams = useMemo(
    () =>
      buildStockQueryParams(
        tabFilter,
        stockFilters.selectedBranchId,
        search || undefined,
        serverFilters.serializedFilter
      ),
    [
      tabFilter,
      stockFilters.selectedBranchId,
      search,
      serverFilters.serializedFilter
    ]
  );

  const stockItemsQuery = api.stock.hooks.useGetStockItems(queryParams, {
    enabled: canReadStock
  });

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
    stockData: stockItemsQuery.data ?? createEmptyPaginatedResponse(),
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

  return (
    <>
      <StockTable
        stock={stock}
        stockFilters={stockFilters}
        advancedFilters={serverFilters.advancedFilters}
        onSearchChange={setSearch}
        onTabPrefetch={prefetchTabData}
      />
      <RestockDialog restockDialog={restockDialog} />
    </>
  );
}
