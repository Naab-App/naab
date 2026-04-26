import { useEffect, useMemo, useRef, useState } from 'react';
import {
  type DashboardStockOverviewCriticalItem,
  hooks as dashboardHooks,
  mapConvexStockOverviewToResponse
} from '@/lib/convex/data/dashboard';
import { useTranslation } from 'react-i18next';
import type { LowStockBranchItem } from '@/components/pages/_app/dashboard/stock-availability-section/stock-item';
import { STOCK_COLORS } from '@/constants/pages/_app/dashboard';
import { useRestockDialog } from '@/hooks/pages/_app/stock/restock-dialog';

export type StockAvailabilitySectionHook = ReturnType<
  typeof useStockAvailabilitySection
>;

function mapCriticalToLowStock(
  items: DashboardStockOverviewCriticalItem[],
  branches?: { id: string; name: string }[]
): LowStockBranchItem[] {
  return items.map((item) => {
    const branchName =
      item.branchName ||
      branches?.find((b) => b.id === item.branchId)?.name ||
      '';

    return {
      stockItemId: item.stockItemId,
      stockItemName: item.stockItemName,
      branchId: item.branchId,
      branchName,
      quantity: item.quantity,
      assetValue: Number(item.assetValue) || 0
    };
  });
}

export function useStockAvailabilitySection() {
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

  const stockOverviewQuery = dashboardHooks.useGetDashboardStockOverview();
  const stockOverviewRaw = stockOverviewQuery.data;
  const stockOverviewData =
    stockOverviewRaw !== undefined
      ? mapConvexStockOverviewToResponse(stockOverviewRaw)
      : undefined;
  const branches = stockOverviewData?.branches;
  const criticalItems = useMemo(
    () =>
      mapCriticalToLowStock(stockOverviewData?.criticalItems ?? [], branches),
    [stockOverviewData?.criticalItems, branches]
  );

  const lowStockCount = stockOverviewData?.counts.lowStock ?? 0;
  const outOfStockCount = stockOverviewData?.counts.outOfStock ?? 0;
  const availableCount = stockOverviewData?.counts.available ?? 0;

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

  return {
    restockDialog,
    containerRef,
    showQuantity,
    stockOverviewQuery: {
      data: stockOverviewData,
      isLoading: stockOverviewQuery.isPending,
      isFetching: stockOverviewQuery.isFetching
    },
    criticalItems,
    branches,
    segments,
    handleRestock
  };
}
