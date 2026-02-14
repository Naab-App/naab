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

interface StockItemProps {
  item: LowStockBranchItem;
  onRestock: (item: LowStockBranchItem) => void;
  showQuantity: boolean;
}

export function StockItem(props: StockItemProps) {
  const { t } = useTranslation();

  return (
    <div className="flex items-center justify-between ps-3 pe-1 py-2 bg-background-surface rounded-lg">
      <div className="flex flex-col gap-y-0.5 min-w-0 flex-1">
        <TruncateText className="text-text-primary text-sm font-medium">
          {props.item.stockItemName}
        </TruncateText>
        <TruncateText className="text-text-tertiary text-xs">
          {props.item.branchName}
        </TruncateText>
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
          onClick={() => props.onRestock(props.item)}
        >
          {t('dashboard.stockAvailability.order')}
        </Button>
      </div>
    </div>
  );
}
