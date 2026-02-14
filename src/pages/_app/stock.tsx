import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '@/api';
import { createEmptyPaginatedResponse } from '@/api/common/api-helpers';
import type { GetStockItemsQueryParams, StockStatus } from '@/api/stock/types';
import type { StockSearch } from '@/schemas/routes/_app/stock';
import { useQueryClient } from '@tanstack/react-query';
import { useSearch } from '@tanstack/react-router';
import type { SortingState } from '@tanstack/react-table';
import { RestockDialog } from '@/components/dialogts/pages/_app/stock/restock-dialog/restock-dialog';
import { StockTable } from '@/components/pages/_app/stock/stock-table/stock-table';
import { PERMISSIONS } from '@/constants/core/permissions';
import { buildQueryParams, getSortingParams } from '@/hooks/common/sorting';
import { usePermissions } from '@/hooks/common/use-permissions';
import { useStock } from '@/hooks/pages/_app/stock';
import { useRestockDialog } from '@/hooks/pages/_app/stock/restock-dialog';
import { useStockFilters } from '@/hooks/pages/_app/stock/stock-filters';

const stockSortFieldMap = {
  name: 'name',
  category: 'category',
  sku: 'sku',
  vendor: 'vendor',
  assetValue: 'assetValue'
} as const;

type StockSortField =
  | 'createdAt'
  | 'name'
  | 'category'
  | 'sku'
  | 'vendor'
  | 'assetValue';

const DEFAULT_PAGE_SIZE = 10;

export function StockPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [sorting, setSorting] = useState<SortingState>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const { tab, category, vendor } = useSearch({ from: '/_app/stock' });
  const { hasPermission } = usePermissions();
  const canReadStock = hasPermission(PERMISSIONS.STOCK_READ);
  const prevTabRef = useRef(tab);

  useEffect(() => {
    if (prevTabRef.current === tab) {
      return;
    }
    prevTabRef.current = tab;
    setPage(1);
  }, [tab]);

  const sortingParams = getSortingParams<StockSortField>(
    sorting,
    stockSortFieldMap
  );

  const restockDialog = useRestockDialog();
  const stockFilters = useStockFilters();
  const prevBranchIdRef = useRef(stockFilters.selectedBranchId);

  useEffect(() => {
    if (prevBranchIdRef.current === stockFilters.selectedBranchId) {
      return;
    }
    prevBranchIdRef.current = stockFilters.selectedBranchId;
    setPage(1);
  }, [stockFilters.selectedBranchId]);

  const buildStockQueryParams = useCallback(
    (
      tabValue: StockSearch['tab'],
      pageValue: number
    ): NonNullable<GetStockItemsQueryParams> => {
      const statusFilter =
        tabValue && tabValue !== 'all' ? (tabValue as StockStatus) : undefined;

      return {
        page: pageValue,
        limit: pageSize,
        ...(search ? { search } : {}),
        ...(statusFilter ? { status: statusFilter } : {}),
        ...(category ? { category } : {}),
        ...(vendor ? { vendor } : {}),
        ...(stockFilters.selectedBranchId
          ? { branchId: stockFilters.selectedBranchId }
          : {}),
        ...(sortingParams.sortBy
          ? { sortBy: sortingParams.sortBy, sortOrder: sortingParams.sortOrder }
          : {})
      };
    },
    [
      category,
      pageSize,
      search,
      sortingParams.sortBy,
      sortingParams.sortOrder,
      stockFilters.selectedBranchId,
      vendor
    ]
  );

  const queryParams = buildStockQueryParams(tab, page);

  const stockItemsQuery = api.stock.hooks.useGetStockItems(
    buildQueryParams(queryParams),
    { enabled: canReadStock }
  );
  const stockData = stockItemsQuery.data;

  const handleSearchChange = useCallback((value: string) => {
    setSearch(value);
    setPage(1);
  }, []);

  const handleSortingChange = useCallback((newSorting: SortingState) => {
    setSorting(newSorting);
    setPage(1);
  }, []);

  const handlePageChange = useCallback((newPage: number) => {
    setPage(newPage);
  }, []);

  const handlePageSizeChange = useCallback((newSize: number) => {
    setPageSize(newSize);
    setPage(1);
  }, []);

  const prefetchTabData = useCallback(
    async (value: NonNullable<StockSearch['tab']>) => {
      if (!canReadStock) {
        return;
      }
      await queryClient.ensureQueryData(
        api.stock.queryOptions.list(
          buildQueryParams(buildStockQueryParams(value, 1))
        )
      );
    },
    [buildStockQueryParams, canReadStock, queryClient]
  );

  const stock = useStock({
    stockData: stockData ?? createEmptyPaginatedResponse({ limit: pageSize }),
    isFetching: stockItemsQuery.isFetching,
    onSearchChange: handleSearchChange,
    onSortingChange: handleSortingChange,
    initialSorting: sorting,
    onRestockClick: (item) =>
      restockDialog.handleOpenWithItem(item, stockFilters.selectedBranchId),
    serverPagination: {
      page,
      pageSize,
      total: stockData?.meta?.total,
      onPageChange: handlePageChange,
      onPageSizeChange: handlePageSizeChange
    }
  });

  return (
    <>
      <StockTable
        stock={stock}
        stockFilters={stockFilters}
        onTabPrefetch={prefetchTabData}
      />
      <RestockDialog restockDialog={restockDialog} />
    </>
  );
}
