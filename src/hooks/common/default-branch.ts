import { useMemo } from 'react';
import { hooks as branchHooks } from '@/lib/convex/data/branches';
import type { BranchCollectionItem } from '@/lib/convex/data/branches/types';
import { clinics as clinicHooks } from '@/lib/convex/data/clinics';
import {
  ALL_BRANCH_STOCK_SCOPE_VALUE,
  useStockBranchScopeStore
} from '@/stores/stock-branch-scope';

interface DefaultBranchOption {
  id: string;
  isMain?: boolean | null;
}

export function getSingleBranchModeBranch<T extends DefaultBranchOption>(
  branches: readonly T[]
): T | undefined {
  return branches.length === 1 ? branches[0] : undefined;
}

function resolveFallbackBranchId(
  branches: readonly DefaultBranchOption[]
): string | undefined {
  const mainBranch = branches.find((branch) => branch.isMain);

  return mainBranch?.id ?? branches[0]?.id;
}

/** Main branch when set, otherwise first branch — used for restock when list scope is "all branches". */
export function getPreferredBranchIdForStockActions(
  branches: readonly DefaultBranchOption[]
): string | undefined {
  return resolveFallbackBranchId(branches);
}

function resolveStoredBranchId(
  branches: readonly DefaultBranchOption[],
  stockBranchScopePreference: string
): string | undefined {
  if (stockBranchScopePreference === ALL_BRANCH_STOCK_SCOPE_VALUE) {
    return undefined;
  }

  return branches.some((branch) => branch.id === stockBranchScopePreference)
    ? stockBranchScopePreference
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
  const stockBranchScopePreference = useStockBranchScopePreference();

  return useMemo(() => {
    const singleBranch = getSingleBranchModeBranch(branches);

    return (
      singleBranch?.id ??
      resolveStoredBranchId(branches, stockBranchScopePreference) ??
      resolveFallbackBranchId(branches)
    );
  }, [branches, stockBranchScopePreference]);
}

export function useDefaultBranchScope(
  branches: readonly DefaultBranchOption[],
  allBranchesValue: string = ALL_BRANCH_STOCK_SCOPE_VALUE
): string {
  const stockBranchScopePreference = useStockBranchScopePreference();

  return useMemo(() => {
    const singleBranch = getSingleBranchModeBranch(branches);

    if (singleBranch) {
      return singleBranch.id;
    }

    const storedBranchId = resolveStoredBranchId(
      branches,
      stockBranchScopePreference
    );

    return storedBranchId ?? allBranchesValue;
  }, [allBranchesValue, branches, stockBranchScopePreference]);
}

export function useSingleBranchMode(options?: { enabled?: boolean }) {
  const activeClinicData = clinicHooks.useGetActiveClinicSelection().data;
  const activeClinicId = activeClinicData?.id ?? '';
  const isEnabled = !!activeClinicId && (options?.enabled ?? true);
  const branchesQuery = branchHooks.useGetBranchCollection(
    isEnabled ? { clinicId: activeClinicId } : undefined,
    { enabled: isEnabled }
  );
  const branches = branchesQuery.data ?? [];
  const singleBranch =
    getSingleBranchModeBranch<BranchCollectionItem>(branches);
  const isSingleBranchMode =
    !!singleBranch || activeClinicData?.branchesCount === 1;

  return {
    branches,
    branchesQuery,
    singleBranch,
    isSingleBranchMode
  };
}
