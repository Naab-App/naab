import { useTranslation } from 'react-i18next';
import {
  type LowStockBranchItem,
  StockItem
} from '@/components/pages/_app/dashboard/stock-availability-section/stock-item';
import { Skeleton } from '@/components/ui/skeleton';

interface LowStockListProps {
  items: LowStockBranchItem[];
  onRestock: (item: LowStockBranchItem) => void;
  showQuantity: boolean;
  isLoading: boolean;
}

export function LowStockList(props: LowStockListProps) {
  const { t } = useTranslation();

  if (props.isLoading) {
    return (
      <div className="flex flex-col gap-y-2">
        <div className="flex items-center justify-between">
          <span className="text-text-tertiary text-[10px] md:text-xs font-medium uppercase tracking-wide">
            {t('dashboard.stockAvailability.lowStockSection')}
          </span>
        </div>
        <div className="flex flex-col gap-y-2">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-14 w-full rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  if (props.items.length === 0) return null;

  return (
    <div className="flex flex-col gap-y-2">
      <div className="flex items-center justify-between">
        <span className="text-text-tertiary text-[10px] md:text-xs font-medium uppercase tracking-wide">
          {t('dashboard.stockAvailability.lowStockSection')}
        </span>
      </div>
      <div className="flex flex-col gap-y-2">
        {props.items.slice(0, 5).map((item) => (
          <StockItem
            key={`${item.stockItemId}-${item.branchId}`}
            item={item}
            onRestock={props.onRestock}
            showQuantity={props.showQuantity}
          />
        ))}
      </div>
    </div>
  );
}
