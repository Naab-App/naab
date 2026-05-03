import { useMemo } from 'react';
import { clinics as clinicHooks } from '@/lib/convex/data/clinics';
import {
  ALL_BRANCH_STOCK_SCOPE_VALUE,
  useStockBranchScopeStore
} from '@/stores/stock-branch-scope';

interface DefaultBranchOption {
  id: string;
  isMain?: boolean | null;
}

function resolveFallbackBranchId(
  branches: readonly DefaultBranchOption[]
): string | undefined {
  const mainBranch = branches.find((branch) => branch.isMain);

  return mainBranch?.id ?? branches[0]?.id;
}

function resolveStoredBranchId(
  branches: readonly DefaultBranchOption[],
  stockBranchScope: string
): string | undefined {
  if (stockBranchScope === ALL_BRANCH_STOCK_SCOPE_VALUE) {
    return undefined;
  }

  return branches.some((branch) => branch.id === stockBranchScope)
    ? stockBranchScope
    : undefined;
}

function useStockBranchScopePreference() {
  const activeClinicData = clinicHooks.useGetActiveClinicSelection().data;
  const activeClinicId = activeClinicData?.id ?? '';

  return useStockBranchScopeStore((state) =>
    activeClinicId
      ? (state.scopesByClinicId[activeClinicId] ?? ALL_BRANCH_STOCK_SCOPE_VALUE)
      : ALL_BRANCH_STOCK_SCOPE_VALUE
  );
}

export function useDefaultBranchId(
  branches: readonly DefaultBranchOption[]
): string | undefined {
  const stockBranchScope = useStockBranchScopePreference();

  return useMemo(
    () =>
      resolveStoredBranchId(branches, stockBranchScope) ??
      resolveFallbackBranchId(branches),
    [branches, stockBranchScope]
  );
}

export function useDefaultBranchScope(
  branches: readonly DefaultBranchOption[],
  allBranchesValue: string = ALL_BRANCH_STOCK_SCOPE_VALUE
): string {
  const stockBranchScope = useStockBranchScopePreference();

  return useMemo(() => {
    const storedBranchId = resolveStoredBranchId(branches, stockBranchScope);

    return storedBranchId ?? allBranchesValue;
  }, [allBranchesValue, branches, stockBranchScope]);
}
