import { useTranslation } from 'react-i18next';

import { StockItem } from './stock-item';
import type { StockItemListItem } from '@/api/stock/types';

interface LowStockListProps {
  items: StockItemListItem[];
  onRestock: (item: StockItemListItem) => void;
  showQuantity: boolean;
}

export function LowStockList(props: LowStockListProps) {
  const translation = useTranslation();

  if (props.items.length === 0) return null;

  return (
    <div className="flex flex-col gap-y-2">
      <div className="flex items-center justify-between">
        <span className="text-text-tertiary text-[10px] md:text-xs font-medium uppercase tracking-wide">
          {translation.t('dashboard.stockAvailability.lowStockSection')}
        </span>
      </div>
      <div className="flex flex-col gap-y-2">
        {props.items.map((item) => (
          <StockItem key={item.id} item={item} onRestock={props.onRestock} showQuantity={props.showQuantity} />
        ))}
      </div>
    </div>
  );
}
