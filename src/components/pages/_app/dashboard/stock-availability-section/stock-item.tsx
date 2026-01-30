import { useTranslation } from 'react-i18next';

interface StockItemProps {
  name: string;
  quantity: number;
}

export function StockItem(props: StockItemProps) {
  const { t } = useTranslation();

  return (
    <div className="flex items-center justify-between py-2 border-b border-border-subtle last:border-b-0">
      <span className="text-text-primary text-sm font-medium">{props.name}</span>
      <span className="text-text-tertiary text-sm">
        {t('dashboard.stockAvailability.quantity', { count: props.quantity })}
      </span>
    </div>
  );
}
