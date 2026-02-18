import { api } from '@/api';
import { createEmptyPaginatedResponse } from '@/api/common/api-helpers';
import { useQueryClient } from '@tanstack/react-query';
import { RestockDialog } from '@/components/dialogts/pages/_app/stock/restock-dialog/restock-dialog';
import { StockTable } from '@/components/pages/_app/stock/stock-table/stock-table';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/use-permissions';
import { useStock } from '@/hooks/pages/_app/stock';
import { useRestockDialog } from '@/hooks/pages/_app/stock/restock-dialog';
import { useStockFilters } from '@/hooks/pages/_app/stock/stock-filters';

export function StockPage() {
  const queryClient = useQueryClient();
  const { hasPermission } = usePermissions();
  const canReadStock = hasPermission(PERMISSIONS.STOCK_READ);

  const restockDialog = useRestockDialog();
  const stockFilters = useStockFilters();

  const stockItemsQuery = api.stock.hooks.useGetStockItems(
    stockFilters.selectedBranchId
      ? { branchId: stockFilters.selectedBranchId }
      : undefined,
    { enabled: canReadStock }
  );

  const prefetchTabData = async () => {
    if (!canReadStock) {
      return;
    }
    await queryClient.ensureQueryData(
      api.stock.queryOptions.list(
        stockFilters.selectedBranchId
          ? { branchId: stockFilters.selectedBranchId }
          : undefined
      )
    );
  };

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
        onTabPrefetch={prefetchTabData}
      />
      <RestockDialog restockDialog={restockDialog} />
    </>
  );
}
