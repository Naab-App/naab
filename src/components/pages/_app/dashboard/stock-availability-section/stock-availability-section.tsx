import { useEffect, useRef, useState } from 'react';

import { useTranslation } from 'react-i18next';

import { api } from '@/api';
import { RestockDialog } from '@/components/pages/_app/stock';
import { Card, CardContent } from '@/components/ui/card';
import { STOCK_COLORS } from '@/constants/pages/_app/dashboard';
import { useRestockDialog } from '@/hooks/pages/_app/stock';

import { LowStockList } from './low-stock-list';
import type { LowStockBranchItem } from './stock-item';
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

  const stockOverviewQuery = api.dashboard.hooks.useGetStockOverview();
  const criticalItems = stockOverviewQuery.data?.criticalItems ?? [];
  const branches = stockOverviewQuery.data?.branches;

  const lowStockCount = stockOverviewQuery.data?.counts.lowStock ?? 0;
  const outOfStockCount = stockOverviewQuery.data?.counts.outOfStock ?? 0;
  const availableCount = stockOverviewQuery.data?.counts.available ?? 0;

  const segments = [
    {
      value: availableCount,
      color: STOCK_COLORS.available,
      label: t('dashboard.stockAvailability.legend.available')
    },
    {
      value: lowStockCount,
      color: STOCK_COLORS.lowStock,
      label: t('dashboard.stockAvailability.legend.lowStock')
    },
    {
      value: outOfStockCount,
      color: STOCK_COLORS.outOfStock,
      label: t('dashboard.stockAvailability.legend.outOfStock')
    }
  ];

  const handleRestock = (item: LowStockBranchItem) => {
    restockDialog.handleOpenWithItem(
      {
        id: item.stockItemId,
        name: item.stockItemName,
        assetValue: item.assetValue
      },
      item.branchId
    );
  };

  return (
    <Card
      ref={containerRef}
      className="gap-y-3 md:gap-y-4 flex-1 w-full h-full"
    >
      <StockSectionHeader />
      <CardContent className="flex flex-col gap-y-5 p-0 md:p-0">
        <StockProgressWithLegend segments={segments} />
        <LowStockList
          items={criticalItems}
          onRestock={handleRestock}
          showQuantity={showQuantity}
          isLoading={stockOverviewQuery.isLoading}
        />
      </CardContent>
      <RestockDialog restockDialog={restockDialog} branches={branches} />
    </Card>
  );
}
