import type { GetStockItemsQueryParams, StockSortBy } from '@/api/stock/types';
import type { ColumnSortMapping } from '@/hooks/common/sorting';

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
