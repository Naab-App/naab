import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { LowStockBranchItem } from '@/@types/pages/_app/dashboard/stock-availability-section/stock-item';
import { clinics as clinicHooks } from '@/lib/convex/data/clinics';
import { hooks as dashboardHooks } from '@/lib/convex/data/dashboard';
import { useTranslation } from 'react-i18next';
import { PERMISSIONS } from '@/constants/core/permissions';
import { STOCK_COLORS } from '@/constants/pages/_app/dashboard';
import {
  useSingleBranchMode,
  useStockBranchScopePreference
} from '@/hooks/common/default-branch';
import { usePermissions } from '@/hooks/common/permissions';
import { useRestockDialog } from '@/hooks/pages/_app/stock/restock-dialog';
import { canUseStockRestockAction } from '@/hooks/pages/_app/stock/stock-form-permissions';
import {
  getDashboardStockOverviewScope,
  mapCriticalStockItemsToLowStock
} from '@/utils/pages/_app/dashboard/stock-overview-scope';

const LOW_STOCK_SHOW_QUANTITY_MIN_WIDTH_PX = 270;

export type StockAvailabilitySectionHook = ReturnType<
  typeof useStockAvailabilitySection
>;

interface StockAvailabilitySectionOptions {
  enabled?: boolean;
}

export function useStockAvailabilitySection(
  options: StockAvailabilitySectionOptions = {}
) {
  const isEnabled = options.enabled ?? true;
  const { t } = useTranslation();
  const restockDialog = useRestockDialog();
  const permissions = usePermissions();
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(0);
  const activeClinicQuery = clinicHooks.useGetActiveClinicSelection();
  const activeClinicId = activeClinicQuery.data?.id ?? '';
  const branchMode = useSingleBranchMode({ enabled: isEnabled });
  const stockBranchScopePreference = useStockBranchScopePreference();
  const { isBranchScopeLoading, stockOverviewParams } = useMemo(
    () =>
      getDashboardStockOverviewScope({
        activeClinicId,
        branches: branchMode.branches,
        branchesLoaded: branchMode.branchesQuery.data !== undefined,
        isSingleBranchMode: branchMode.isSingleBranchMode,
        singleBranchId: branchMode.singleBranch?.id,
        stockBranchScopePreference
      }),
    [
      activeClinicId,
      branchMode.branches,
      branchMode.branchesQuery.data,
      branchMode.isSingleBranchMode,
      branchMode.singleBranch?.id,
      stockBranchScopePreference
    ]
  );

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;

    let rafId: number | null = null;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;

      if (rafId !== null) {
        cancelAnimationFrame(rafId);
      }

      rafId = requestAnimationFrame(() => {
        rafId = null;
        setContainerWidth(entry.contentRect.width);
      });
    });

    observer.observe(element);

    return () => {
      observer.disconnect();
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
      }
    };
  }, []);

  const showQuantity =
    containerWidth === 0 ||
    containerWidth >= LOW_STOCK_SHOW_QUANTITY_MIN_WIDTH_PX;

  const stockOverviewQuery = dashboardHooks.useGetDashboardStockOverview(
    stockOverviewParams,
    {
      enabled: isEnabled && activeClinicId.length > 0 && !isBranchScopeLoading
    }
  );
  const stockOverviewData = stockOverviewQuery.data;
  const branches = stockOverviewData?.branches;
  const criticalItems = useMemo(
    () =>
      mapCriticalStockItemsToLowStock(
        stockOverviewData?.criticalItems ?? [],
        branches
      ),
    [stockOverviewData?.criticalItems, branches]
  );

  const segments = useMemo(
    () => [
      {
        value: stockOverviewData?.counts.available ?? 0,
        color: STOCK_COLORS.available,
        label: t('dashboard.stockAvailability.legend.available')
      },
      {
        value: stockOverviewData?.counts.lowStock ?? 0,
        color: STOCK_COLORS.lowStock,
        label: t('dashboard.stockAvailability.legend.lowStock')
      },
      {
        value: stockOverviewData?.counts.outOfStock ?? 0,
        color: STOCK_COLORS.outOfStock,
        label: t('dashboard.stockAvailability.legend.outOfStock')
      }
    ],
    [
      stockOverviewData?.counts.available,
      stockOverviewData?.counts.lowStock,
      stockOverviewData?.counts.outOfStock,
      t
    ]
  );

  const canUseStockControls = canUseStockRestockAction({
    isPermissionsReady: permissions.isPermissionsReady,
    hasStockUpdatePermission: permissions.hasPermission(
      PERMISSIONS.STOCK_UPDATE
    ),
    hasStockRefillPermission: permissions.hasPermission(
      PERMISSIONS.STOCK_REFILL
    )
  });
  const handleRestock = useCallback(
    (item: LowStockBranchItem) => {
      restockDialog.handleOpenWithItem(
        {
          id: item.stockItemId,
          name: item.stockItemName,
          assetValue: item.assetValue
        },
        item.branchId
      );
    },
    [restockDialog]
  );

  const isLoading =
    isEnabled &&
    (activeClinicQuery.isPending ||
      isBranchScopeLoading ||
      stockOverviewQuery.isPending);

  return {
    restockDialog,
    containerRef,
    showQuantity,
    isLoading,
    stockOverviewQuery: {
      data: stockOverviewData,
      isLoading,
      isFetching:
        isEnabled &&
        (branchMode.branchesQuery.isFetching || stockOverviewQuery.isFetching)
    },
    criticalItems,
    branches,
    isSingleBranchMode: branchMode.isSingleBranchMode,
    segments,
    handleRestock: canUseStockControls ? handleRestock : undefined
  };
}
