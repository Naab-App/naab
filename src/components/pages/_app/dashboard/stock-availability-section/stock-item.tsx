import { useTranslation } from 'react-i18next';

import type { StockItemListItem } from '@/api/stock/types';
import { Button } from '@/components/ui/button';

interface StockItemProps {
  item: StockItemListItem;
  onRestock: (item: StockItemListItem) => void;
  showQuantity: boolean;
}

export function StockItem(props: StockItemProps) {
  const { t } = useTranslation();

  return (
    <div className="flex items-center justify-between ps-3 pe-1 py-1 h-10 bg-background-surface rounded-lg">
      <span className="text-text-primary text-sm font-medium">
        {props.item.name}
      </span>
      <div className="flex items-center gap-x-4 h-full">
        {props.showQuantity && (
          <span className="text-text-tertiary text-sm">
            {t('dashboard.stockAvailability.quantity', {
              count: props.item.totalQuantity ?? 0
            })}
          </span>
        )}
        <Button
          variant="secondary"
          size="sm"
          className="h-full text-primary px-4 font-medium"
          onClick={() => props.onRestock(props.item)}
        >
          {t('dashboard.stockAvailability.order')}
        </Button>
      </div>
    </div>
  );
}
