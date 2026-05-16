import type { BranchLookup } from '@/@types/pages/_app/dashboard/stock-availability-section/low-stock-list';
import { useTranslation } from 'react-i18next';
import { ScrollableListContainer } from '@/components/common/scrollable-list-container';
import {
  type LowStockBranchItem,
  StockItem
} from '@/components/pages/_app/dashboard/stock-availability-section/stock-item';

interface LowStockListProps {
  items: LowStockBranchItem[];
  onRestock?: (item: LowStockBranchItem) => void;
  showQuantity: boolean;
  isSingleBranchMode?: boolean;
  branches?: BranchLookup[];
}

export function LowStockList(props: LowStockListProps) {
  const { t } = useTranslation();

  if (props.items.length === 0) return null;

  return (
    <div className="flex min-w-0 min-h-0 flex-1 flex-col gap-y-2">
      <div className="flex items-center justify-between shrink-0">
        <span className="text-text-tertiary text-[10px] md:text-xs font-medium uppercase tracking-wide">
          {t('dashboard.stockAvailability.lowStockSection')}
        </span>
      </div>
      <ScrollableListContainer className="flex min-w-0 flex-col gap-y-2">
        {props.items.map((item) => (
          <StockItem
            key={`${item.stockItemId}-${item.branchId}`}
            item={item}
            onRestock={props.onRestock}
            showQuantity={props.showQuantity}
            showBranchName={!props.isSingleBranchMode}
            branches={props.branches}
          />
        ))}
      </ScrollableListContainer>
    </div>
  );
}
