import { useEffect, useRef, useState } from 'react';

import { useTranslation } from 'react-i18next';

import type { LowStockBranchItem } from './stock-item';
import { api } from '@/api';
import type { StockItemListResponse } from '@/api/stock';
import { RestockDialog } from '@/components/pages/_app/stock';
import { Card, CardContent } from '@/components/ui/card';
import { STOCK_COLORS } from '@/constants/pages/_app/dashboard';
import { useRestockDialog } from '@/hooks/pages/_app/stock';

import { LowStockList } from './low-stock-list';
import { StockProgressWithLegend } from './stock-progress-with-legend';
import { StockSectionHeader } from './stock-section-header';

export function StockAvailabilitySection() {
  const { t } = useTranslation();
  const restockDialog = useRestockDialog();
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(0);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      requestAnimationFrame(() => setContainerWidth(entry.contentRect.width));
    });

    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const showQuantity = containerWidth === 0 || containerWidth >= 270;

  const { data: lowStockData } = api.stock.hooks.useGetStockItems({ status: 'low_stock', limit: 5 });
  const { data: outOfStockData } = api.stock.hooks.useGetStockItems({ status: 'out_of_stock', limit: 5 });
  const { data: allStockData } = api.stock.hooks.useGetStockItems({ limit: 1 });

  const lowStockItems = (lowStockData as StockItemListResponse | undefined)?.data ?? [];
  const outOfStockItems = (outOfStockData as StockItemListResponse | undefined)?.data ?? [];
  const criticalItems = [...outOfStockItems, ...lowStockItems].slice(0, 5);

  const totalProduct = (allStockData as StockItemListResponse | undefined)?.meta?.total ?? 0;
  const lowStockCount = (lowStockData as StockItemListResponse | undefined)?.meta?.total ?? 0;
  const outOfStockCount = (outOfStockData as StockItemListResponse | undefined)?.meta?.total ?? 0;
  const availableCount = Math.max(0, totalProduct - lowStockCount - outOfStockCount);

  const segments = [
    {
      value: availableCount,
      color: STOCK_COLORS.available,
      label: t('dashboard.stockAvailability.legend.available'),
    },
    {
      value: lowStockCount,
      color: STOCK_COLORS.lowStock,
      label: t('dashboard.stockAvailability.legend.lowStock'),
    },
    {
      value: outOfStockCount,
      color: STOCK_COLORS.outOfStock,
      label: t('dashboard.stockAvailability.legend.outOfStock'),
    },
  ];

  const handleRestock = (item: LowStockBranchItem) => {
    restockDialog.handleOpenWithItem(
      { id: item.stockItemId, name: item.stockItemName, assetValue: item.assetValue },
      item.branchId
    );
  };

  return (
    <Card ref={containerRef} className="gap-y-3 md:gap-y-4 flex-1 w-full h-full">
      <StockSectionHeader />
      <CardContent className="flex flex-col gap-y-5 p-0 md:p-0">
        <StockProgressWithLegend segments={segments} />
        <LowStockList items={criticalItems} onRestock={handleRestock} showQuantity={showQuantity} />
      </CardContent>
      <RestockDialog restockDialog={restockDialog} />
    </Card>
  );
}
