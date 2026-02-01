import { useState } from 'react';

import { api } from '@/api';
import { createEmptyPaginatedResponse } from '@/api/common';
import type { GetStockItemsQueryParams, StockStatus } from '@/api/stock';
import { PERMISSIONS } from '@/constants/core/route-permissions';
import { useSearch } from '@tanstack/react-router';
import type { SortingState } from '@tanstack/react-table';

import { PageLayout } from '@/components/common/page-layout';
import { RestockDialog, StockTable } from '@/components/pages/_app/stock';
import { buildQueryParams, getSortingParams, usePermissions } from '@/hooks/common';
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

export function StockPage() {
  const [search, setSearch] = useState('');
  const [sorting, setSorting] = useState<SortingState>([]);
  const { tab, category, vendor, branchId } = useSearch({ from: '/_app/stock' });
  const { hasPermission } = usePermissions();
  const canReadStock = hasPermission(PERMISSIONS.STOCK_READ);

  const sortingParams = getSortingParams<StockSortField>(
    sorting,
    stockSortFieldMap
  );

  const statusFilter = tab && tab !== 'all' ? (tab as StockStatus) : undefined;

  const queryParams: GetStockItemsQueryParams = {
    ...(search ? { search } : {}),
    ...(statusFilter ? { status: statusFilter } : {}),
    ...(category ? { category } : {}),
    ...(vendor ? { vendor } : {}),
    // TODO: Temporarily disabled branchId filtering until backend fix is deployed
    // ...(branchId ? { branchId } : {}),
    ...(sortingParams.sortBy
      ? { sortBy: sortingParams.sortBy, sortOrder: sortingParams.sortOrder }
      : {})
  };

  const { data: stockData } = api.stock.useGetStockItems(
    buildQueryParams(queryParams),
    { enabled: canReadStock }
  );

  const restockDialog = useRestockDialog();
  const stockFilters = useStockFilters();

  const stock = useStock({
    stockData: stockData ?? createEmptyPaginatedResponse({ limit: 100 }),
    onSearchChange: setSearch,
    onSortingChange: setSorting,
    initialSorting: sorting,
    onRestockClick: (item) =>
      restockDialog.handleOpenWithItem(item, stockFilters.selectedBranchId)
  });

  return (
    <PageLayout>
      <StockTable stock={stock} stockFilters={stockFilters} />
      <RestockDialog restockDialog={restockDialog} />
    </PageLayout>
  );
}
