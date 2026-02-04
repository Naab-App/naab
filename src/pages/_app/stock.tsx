import { useCallback, useState } from 'react';

import { api } from '@/api';
import { createEmptyPaginatedResponse } from '@/api/common';
import type { GetStockItemsQueryParams, StockStatus } from '@/api/stock';
import { useSearch } from '@tanstack/react-router';
import type { SortingState } from '@tanstack/react-table';

import { PageLayout } from '@/components/common/page-layout';
import { RestockDialog, StockTable } from '@/components/pages/_app/stock';
import { PERMISSIONS } from '@/constants/core/permissions';
import {
  buildQueryParams,
  getSortingParams,
  usePermissions
} from '@/hooks/common';
import {
  useRestockDialog,
  useStock,
  useStockFilters
} from '@/hooks/pages/_app/stock';

const stockSortFieldMap = {
  name: 'name',
  category: 'category',
  sku: 'sku',
  vendor: 'vendor',
  quantity: 'quantity',
  assetValue: 'assetValue'
} as const;

type StockSortField =
  | 'createdAt'
  | 'name'
  | 'category'
  | 'sku'
  | 'vendor'
  | 'quantity'
  | 'assetValue';

const DEFAULT_PAGE_SIZE = 10;

export function StockPage() {
  const [search, setSearch] = useState('');
  const [sorting, setSorting] = useState<SortingState>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const { tab, category, vendor } = useSearch({ from: '/_app/stock' });
  const { hasPermission } = usePermissions();
  const canReadStock = hasPermission(PERMISSIONS.STOCK_READ);

  const sortingParams = getSortingParams<StockSortField>(
    sorting,
    stockSortFieldMap
  );

  const statusFilter = tab && tab !== 'all' ? (tab as StockStatus) : undefined;

  const restockDialog = useRestockDialog();
  const stockFilters = useStockFilters();

  const queryParams: GetStockItemsQueryParams = {
    page,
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
    <PageLayout>
      <StockTable stock={stock} stockFilters={stockFilters} />
      <RestockDialog restockDialog={restockDialog} />
    </PageLayout>
  );
}
