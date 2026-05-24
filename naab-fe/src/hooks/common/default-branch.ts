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

function pickBranchFromScopePreference(
  branches: readonly DefaultBranchOption[],
  preference: string
): string | undefined {
  const singleBranch = getSingleBranchModeBranch(branches);
  if (singleBranch) return singleBranch.id;
  if (preference === ALL_BRANCH_STOCK_SCOPE_VALUE) return undefined;

  return branches.some((branch) => branch.id === preference)
    ? preference
    : undefined;
}

export function useStockBranchScopePreference() {
  const activeClinicId =
    clinicHooks.useGetActiveClinicSelection().data?.id ?? '';

  return useStockBranchScopeStore((state) =>
    activeClinicId
      ? (state.scopesByClinicId[activeClinicId] ?? ALL_BRANCH_STOCK_SCOPE_VALUE)
      : ALL_BRANCH_STOCK_SCOPE_VALUE
  );
}

export function useDefaultBranchId(
  branches: readonly DefaultBranchOption[]
): string | undefined {
  const preference = useStockBranchScopePreference();

  return useMemo(() => {
    const picked = pickBranchFromScopePreference(branches, preference);

    return picked ?? (branches.find((branch) => branch.isMain) ?? branches[0])?.id;
  }, [branches, preference]);
}

export function useDefaultBranchScope(
  branches: readonly DefaultBranchOption[],
  allBranchesValue: string = ALL_BRANCH_STOCK_SCOPE_VALUE
): string {
  const preference = useStockBranchScopePreference();

  return useMemo(
    () =>
      pickBranchFromScopePreference(branches, preference) ?? allBranchesValue,
    [allBranchesValue, branches, preference]
  );
}

export function useSingleBranchMode(options?: { enabled?: boolean }) {
  const activeClinicData = clinicHooks.useGetActiveClinicSelection().data;
  const activeClinicId = activeClinicData?.id ?? '';
  const isEnabled = Boolean(activeClinicId && (options?.enabled ?? true));
  const branchesQuery = branchHooks.useGetBranchCollection(
    isEnabled ? { clinicId: activeClinicId } : undefined,
    { enabled: isEnabled }
  );
  const branches = branchesQuery.data ?? [];
  const singleBranch =
    getSingleBranchModeBranch<BranchCollectionItem>(branches);

  return {
    branches,
    branchesQuery,
    singleBranch,
    isSingleBranchMode:
      Boolean(singleBranch) || activeClinicData?.branchesCount === 1
  };
}
