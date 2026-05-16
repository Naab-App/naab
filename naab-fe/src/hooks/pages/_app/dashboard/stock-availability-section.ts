import { useEffect, useMemo, useRef, useState } from 'react';
import { clinics as clinicHooks } from '@/lib/convex/data/clinics';
import {
  type DashboardStockOverviewCriticalItem,
  type GetDashboardStockOverviewQueryParams,
  hooks as dashboardHooks,
  mapConvexStockOverviewToResponse
} from '@/lib/convex/data/dashboard';
import { useTranslation } from 'react-i18next';
import type { LowStockBranchItem } from '@/components/pages/_app/dashboard/stock-availability-section/stock-item';
import { PERMISSIONS } from '@/constants/core/permissions';
import { STOCK_COLORS } from '@/constants/pages/_app/dashboard';
import { useSingleBranchMode } from '@/hooks/common/default-branch';
import { usePermissions } from '@/hooks/common/permissions';
import { useRestockDialog } from '@/hooks/pages/_app/stock/restock-dialog';
import { canUseStockRestockAction } from '@/hooks/pages/_app/stock/stock-form-permissions';
import {
  ALL_BRANCH_STOCK_SCOPE_VALUE,
  useStockBranchScopeStore
} from '@/stores/stock-branch-scope';

export type StockAvailabilitySectionHook = ReturnType<
  typeof useStockAvailabilitySection
>;

interface StockAvailabilitySectionOptions {
  enabled?: boolean;
}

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
  const activeClinicData = activeClinicQuery.data;
  const activeClinicId = activeClinicData?.id ?? '';
  const branchMode = useSingleBranchMode({ enabled: isEnabled });
  const stockBranchScope = useStockBranchScopeStore((state) =>
    activeClinicId
      ? (state.scopesByClinicId[activeClinicId] ?? ALL_BRANCH_STOCK_SCOPE_VALUE)
      : ALL_BRANCH_STOCK_SCOPE_VALUE
  );
  const effectiveStockBranchScope =
    branchMode.singleBranch?.id ?? stockBranchScope;
  const isSingleBranchResolving =
    branchMode.isSingleBranchMode && !branchMode.singleBranch;
  const shouldScopeToBranch =
    activeClinicId.length > 0 &&
    (effectiveStockBranchScope !== ALL_BRANCH_STOCK_SCOPE_VALUE ||
      isSingleBranchResolving);
  const isBranchScopeLoading =
    isEnabled &&
    shouldScopeToBranch &&
    (isSingleBranchResolving || branchMode.branchesQuery.data === undefined);
  const isSelectedBranchAvailable =
    shouldScopeToBranch &&
    !isSingleBranchResolving &&
    branchMode.branches.some(
      (branch) => branch.id === effectiveStockBranchScope
    );
  const stockOverviewParams = useMemo(
    (): GetDashboardStockOverviewQueryParams | undefined =>
      isSelectedBranchAvailable
        ? { branchId: effectiveStockBranchScope }
        : undefined,
    [effectiveStockBranchScope, isSelectedBranchAvailable]
  );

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

  const stockOverviewQuery = dashboardHooks.useGetDashboardStockOverview(
    stockOverviewParams,
    {
      enabled: isEnabled && activeClinicId.length > 0 && !isBranchScopeLoading
    }
  );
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

  const canUseStockControls = canUseStockRestockAction({
    isPermissionsReady: permissions.isPermissionsReady,
    hasStockUpdatePermission: permissions.hasPermission(
      PERMISSIONS.STOCK_UPDATE
    ),
    hasStockRefillPermission: permissions.hasPermission(
      PERMISSIONS.STOCK_REFILL
    )
  });
  const handleRestock = canUseStockControls
    ? (item: LowStockBranchItem) => {
        restockDialog.handleOpenWithItem(
          {
            id: item.stockItemId,
            name: item.stockItemName,
            assetValue: item.assetValue
          },
          item.branchId
        );
      }
    : undefined;

  return {
    restockDialog,
    containerRef,
    showQuantity,
    stockOverviewQuery: {
      data: stockOverviewData,
      isLoading:
        isEnabled &&
        (activeClinicQuery.isPending ||
          isBranchScopeLoading ||
          stockOverviewQuery.isPending),
      isFetching:
        isEnabled &&
        (branchMode.branchesQuery.isFetching || stockOverviewQuery.isFetching)
    },
    criticalItems,
    branches,
    isSingleBranchMode: branchMode.isSingleBranchMode,
    segments,
    handleRestock
  };
}
