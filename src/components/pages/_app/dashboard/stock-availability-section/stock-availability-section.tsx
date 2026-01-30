import { useTranslation } from 'react-i18next';

import { StockItem } from './stock-item';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { SegmentedProgress } from '@/components/ui/segmented-progress';

interface StockData {
  totalAsset: number;
  totalProduct: number;
  available: number;
  lowStock: number;
  outOfStock: number;
  lowStockItems: Array<{
    id: string;
    name: string;
    quantity: number;
  }>;
}

const STOCK_COLORS = {
  available: '#00D1D1',
  lowStock: '#F59E0B',
  outOfStock: '#FF4D6D'
};

const mockStockData: StockData = {
  totalAsset: 53000,
  totalProduct: 442,
  available: 380,
  lowStock: 52,
  outOfStock: 10,
  lowStockItems: [
    { id: '1', name: 'Dental Brush', quantity: 3 },
    { id: '2', name: 'Charmflex Regular', quantity: 2 }
  ]
};

export function StockAvailabilitySection() {
  const { t } = useTranslation();
  const stockData = mockStockData;

  const segments = [
    { value: stockData.available, color: STOCK_COLORS.available },
    { value: stockData.lowStock, color: STOCK_COLORS.lowStock },
    { value: stockData.outOfStock, color: STOCK_COLORS.outOfStock }
  ];

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value);
  };

  return (
    <Card className="gap-y-3 md:gap-y-4 flex-1 w-full">
      <CardHeader className="p-0 md:p-0">
        <CardTitle className="flex flex-col gap-y-0">
          <p className="text-text-primary text-sm md:text-base font-semibold">
            {t('dashboard.stockAvailability.title')}
          </p>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-y-4 p-0 md:p-0">
        <div className="flex gap-x-8">
          <div className="flex flex-col gap-y-0.5">
            <span className="text-text-tertiary text-[10px] md:text-xs font-medium uppercase tracking-wide">
              {t('dashboard.stockAvailability.totalAsset')}
            </span>
            <span className="text-text-primary text-lg md:text-xl font-semibold">
              {formatCurrency(stockData.totalAsset)}
            </span>
          </div>
          <div className="flex flex-col gap-y-0.5">
            <span className="text-text-tertiary text-[10px] md:text-xs font-medium uppercase tracking-wide">
              {t('dashboard.stockAvailability.totalProduct')}
            </span>
            <span className="text-text-primary text-lg md:text-xl font-semibold">
              {stockData.totalProduct}
            </span>
          </div>
        </div>
        <div className="flex flex-col gap-y-2">
          <SegmentedProgress segments={segments} height="h-2.5" />
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            <div className="flex items-center gap-x-1.5">
              <div
                className="size-2.5 rounded-full"
                style={{ backgroundColor: STOCK_COLORS.available }}
              />
              <span className="text-text-secondary text-xs">
                {t('dashboard.stockAvailability.legend.available')}
              </span>
            </div>
            <div className="flex items-center gap-x-1.5">
              <div
                className="size-2.5 rounded-full"
                style={{ backgroundColor: STOCK_COLORS.lowStock }}
              />
              <span className="text-text-secondary text-xs">
                {t('dashboard.stockAvailability.legend.lowStock')}
              </span>
            </div>
            <div className="flex items-center gap-x-1.5">
              <div
                className="size-2.5 rounded-full"
                style={{ backgroundColor: STOCK_COLORS.outOfStock }}
              />
              <span className="text-text-secondary text-xs">
                {t('dashboard.stockAvailability.legend.outOfStock')}
              </span>
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-y-2">
          <div className="flex items-center justify-between">
            <span className="text-text-tertiary text-[10px] md:text-xs font-medium uppercase tracking-wide">
              {t('dashboard.stockAvailability.lowStockSection')}
            </span>
            <button
              type="button"
              className="text-primary text-xs font-medium hover:underline"
            >
              {t('dashboard.stockAvailability.viewAll')}
            </button>
          </div>
          <div className="flex flex-col">
            {stockData.lowStockItems.map((item) => (
              <StockItem key={item.id} name={item.name} quantity={item.quantity} />
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
