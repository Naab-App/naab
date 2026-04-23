import { useCallback } from 'react';
import type {
  BranchLookup,
  LowStockBranchItem
} from '@/@types/pages/_app/dashboard/stock-availability-section/stock-item';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { Button } from '@/components/ui/button';

export type { LowStockBranchItem } from '@/@types/pages/_app/dashboard/stock-availability-section/stock-item';

interface StockItemProps {
  item: LowStockBranchItem;
  onRestock: (item: LowStockBranchItem) => void;
  showQuantity: boolean;
  branches?: BranchLookup[];
}

export function StockItem(props: StockItemProps) {
  const { t } = useTranslation();

  const handleRestock = useCallback(() => {
    props.onRestock(props.item);
  }, [props.onRestock, props.item]);

  const displayBranchName =
    props.item.branchName ||
    props.branches?.find((b) => b.id === props.item.branchId)?.name ||
    '';

  return (
    <div className="flex items-center justify-between px-3 py-2 bg-background-surface rounded-lg">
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
