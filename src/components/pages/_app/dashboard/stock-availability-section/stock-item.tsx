import { useCallback } from 'react';
import { api } from '@/api';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { Button } from '@/components/ui/button';

export interface LowStockBranchItem {
  stockItemId: string;
  stockItemName: string;
  branchId: string;
  branchName: string;
  quantity: number;
  assetValue: number;
}

interface BranchLookup {
  id: string;
  name: string;
}

interface StockItemProps {
  item: LowStockBranchItem;
  onRestock: (item: LowStockBranchItem) => void;
  showQuantity: boolean;
  branches?: BranchLookup[];
}

const RESTOCK_DIALOG_STOCK_LIST_LIMIT = 100;

export function StockItem(props: StockItemProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const handleRestock = useCallback(() => {
    props.onRestock(props.item);
  }, [props.onRestock, props.item]);

  const prefetchBranchStockList = useCallback(() => {
    void queryClient.prefetchQuery(
      api.stock.queryOptions.list({
        branchId: props.item.branchId,
        limit: RESTOCK_DIALOG_STOCK_LIST_LIMIT
      })
    );
  }, [queryClient, props.item.branchId]);

  const displayBranchName =
    props.item.branchName ||
    props.branches?.find((b) => b.id === props.item.branchId)?.name ||
    '';

  return (
    <div
      className="flex items-center justify-between px-3 py-2 bg-background-surface rounded-lg"
      onPointerEnter={prefetchBranchStockList}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-y-0.5 overflow-hidden">
        <TruncateText className="text-text-primary text-sm font-medium w-fit">
          {props.item.stockItemName}
        </TruncateText>
        {displayBranchName && (
          <TruncateText className="text-text-tertiary text-xs">
            {displayBranchName}
          </TruncateText>
        )}
      </div>
      <div className="flex items-center gap-x-4 h-full shrink-0">
        {props.showQuantity && (
          <span className="text-text-tertiary text-sm">
            {t('dashboard.stockAvailability.quantity', {
              count: props.item.quantity
            })}
          </span>
        )}
        <Button
          variant="secondary"
          size="sm"
          className="h-8 text-primary px-4 font-medium"
          onClick={handleRestock}
        >
          {t('dashboard.stockAvailability.order')}
        </Button>
      </div>
    </div>
  );
}
