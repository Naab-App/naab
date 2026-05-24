import type { GetDashboardStockOverviewQueryParams } from '@/lib/convex/data/dashboard';
import type { DashboardStockOverviewCriticalItem } from '@/lib/convex/data/dashboard/types';
import type { LowStockBranchItem } from '@/@types/pages/_app/dashboard/stock-availability-section/stock-item';
import { ALL_BRANCH_STOCK_SCOPE_VALUE } from '@/stores/stock-branch-scope';

type StockScopeBranch = { id: string; isMain?: boolean | null };

export function resolveDashboardStockScopeKey(
  branches: readonly StockScopeBranch[],
  stockBranchScopePreference: string
): string {
  if (branches.length === 1) {
    return branches[0]?.id ?? ALL_BRANCH_STOCK_SCOPE_VALUE;
  }

  if (
    stockBranchScopePreference !== ALL_BRANCH_STOCK_SCOPE_VALUE &&
    branches.some((branch) => branch.id === stockBranchScopePreference)
  ) {
    return stockBranchScopePreference;
  }

  return ALL_BRANCH_STOCK_SCOPE_VALUE;
}

export function branchIdFromDashboardStockScopeKey(
  stockScopeKey: string
): string | undefined {
  return stockScopeKey === ALL_BRANCH_STOCK_SCOPE_VALUE
    ? undefined
    : stockScopeKey;
}

interface DashboardStockOverviewScopeInput {
  activeClinicId: string;
  branches: readonly StockScopeBranch[];
  branchesLoaded: boolean;
  isSingleBranchMode: boolean;
  singleBranchId: string | undefined;
  stockBranchScopePreference: string;
}

interface DashboardStockOverviewScopeResult {
  isBranchScopeLoading: boolean;
  stockOverviewParams: GetDashboardStockOverviewQueryParams | undefined;
}

const noStockOverviewScope: DashboardStockOverviewScopeResult = {
  isBranchScopeLoading: false,
  stockOverviewParams: undefined
};

export function getDashboardStockOverviewScope(
  input: DashboardStockOverviewScopeInput
): DashboardStockOverviewScopeResult {
  const isSingleBranchResolving =
    input.isSingleBranchMode && input.singleBranchId === undefined;
  const effectivePreference =
    input.singleBranchId ?? input.stockBranchScopePreference;

  if (
    input.activeClinicId.length === 0 ||
    (effectivePreference === ALL_BRANCH_STOCK_SCOPE_VALUE &&
      !isSingleBranchResolving)
  ) {
    return noStockOverviewScope;
  }

  if (isSingleBranchResolving || !input.branchesLoaded) {
    return { isBranchScopeLoading: true, stockOverviewParams: undefined };
  }

  const branchId = branchIdFromDashboardStockScopeKey(
    resolveDashboardStockScopeKey(
      input.branches,
      input.stockBranchScopePreference
    )
  );

  return branchId
    ? { isBranchScopeLoading: false, stockOverviewParams: { branchId } }
    : noStockOverviewScope;
}

export function mapCriticalStockItemsToLowStock(
  items: DashboardStockOverviewCriticalItem[],
  branches?: { id: string; name: string }[]
): LowStockBranchItem[] {
  const branchNameById = branches
    ? new Map(branches.map((branch) => [branch.id, branch.name]))
    : undefined;

  return items.map((item) => ({
    stockItemId: item.stockItemId,
    stockItemName: item.stockItemName,
    branchId: item.branchId,
    branchName:
      item.branchName ?? branchNameById?.get(item.branchId) ?? '',
    quantity: item.quantity,
    assetValue: Number(item.assetValue) || 0
  }));
}
