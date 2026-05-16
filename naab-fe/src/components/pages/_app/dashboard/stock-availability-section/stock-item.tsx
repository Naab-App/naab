import { useCallback } from 'react';
import type {
  BranchLookup,
  LowStockBranchItem
} from '@/@types/pages/_app/dashboard/stock-availability-section/stock-item';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';

export type { LowStockBranchItem } from '@/@types/pages/_app/dashboard/stock-availability-section/stock-item';

interface StockItemProps {
  item: LowStockBranchItem;
  onRestock?: (item: LowStockBranchItem) => void;
  showQuantity: boolean;
  showBranchName?: boolean;
  branches?: BranchLookup[];
}

export function StockItem(props: StockItemProps) {
  const { t } = useTranslation();
  const canRestock = !!props.onRestock;

  const handleRestock = useCallback(() => {
    props.onRestock?.(props.item);
  }, [props.onRestock, props.item]);

  const displayBranchName =
    props.item.branchName ||
    props.branches?.find((b) => b.id === props.item.branchId)?.name ||
    '';

  const content = (
    <>
      <div className="flex min-w-0 flex-1 flex-col gap-y-0.5 overflow-hidden">
        <div className="flex min-w-0 items-center">
          <TruncateText className="w-fit max-w-fit text-text-primary text-sm font-medium">
            {props.item.stockItemName}
          </TruncateText>
        </div>
        {props.showBranchName !== false && displayBranchName && (
          <div className="flex min-w-0 items-center">
            <TruncateText className="w-fit max-w-fit text-text-tertiary text-xs">
              {displayBranchName}
            </TruncateText>
          </div>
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
        {canRestock && (
          <span className="rounded-lg bg-secondary px-4 py-1.5 text-sm font-medium text-primary transition-colors group-hover:bg-secondary-hover">
            {t('dashboard.stockAvailability.order')}
          </span>
        )}
      </div>
    </>
  );

  if (!canRestock) {
    return (
      <div className="flex w-full items-center justify-between gap-x-3 rounded-lg bg-background-surface px-3 py-2 text-start">
        {content}
      </div>
    );
  }

  return (
    <button
      type="button"
      className="group flex w-full cursor-pointer items-center justify-between gap-x-3 rounded-lg bg-background-surface px-3 py-2 text-start outline-none transition-colors hover:bg-background-table-header focus-visible:ring-0.4 focus-visible:ring-border-default/50"
      onClick={handleRestock}
    >
      {content}
    </button>
  );
}
