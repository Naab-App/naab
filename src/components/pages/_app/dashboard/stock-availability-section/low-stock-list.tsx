import { useRef } from 'react';
import { CaretDownIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import {
  type LowStockBranchItem,
  StockItem
} from '@/components/pages/_app/dashboard/stock-availability-section/stock-item';
import { Skeleton } from '@/components/ui/skeleton';
import { useBottomScrollAwareness } from '@/hooks/common/use-bottom-scroll-awareness';
import { cn } from '@/utils/common/cn';

interface BranchLookup {
  id: string;
  name: string;
}

interface LowStockListProps {
  items: LowStockBranchItem[];
  onRestock: (item: LowStockBranchItem) => void;
  showQuantity: boolean;
  isLoading: boolean;
  branches?: BranchLookup[];
}

export function LowStockList(props: LowStockListProps) {
  const { t } = useTranslation();
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const showBelowAwareness = useBottomScrollAwareness(scrollContainerRef);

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
    <div className="flex flex-col gap-y-2 min-h-0 flex-1">
      <div className="flex items-center justify-between shrink-0">
        <span className="text-text-tertiary text-[10px] md:text-xs font-medium uppercase tracking-wide">
          {t('dashboard.stockAvailability.lowStockSection')}
        </span>
      </div>
      <div className="relative flex-1 min-h-0">
        <div
          ref={scrollContainerRef}
          className="flex flex-col gap-y-2 h-full overflow-y-auto hide-scrollbar"
        >
          {props.items.map((item) => (
            <StockItem
              key={`${item.stockItemId}-${item.branchId}`}
              item={item}
              onRestock={props.onRestock}
              showQuantity={props.showQuantity}
              branches={props.branches}
            />
          ))}
        </div>
        <div
          aria-hidden
          className={cn(
            'pointer-events-none absolute inset-x-0 bottom-2 z-10 flex justify-center transition-opacity duration-300',
            showBelowAwareness ? 'opacity-100' : 'opacity-0'
          )}
        >
          <CaretDownIcon
            className="size-4 text-text-secondary animate-scroll-hint-down"
            weight="bold"
          />
        </div>
      </div>
    </div>
  );
}
