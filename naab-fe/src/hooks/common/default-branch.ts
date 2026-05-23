import { hooks as branchHooks } from '@/lib/convex/data/branches';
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

function resolveMainOrFirstBranchId(
  branches: readonly DefaultBranchOption[]
): string | undefined {
  return (branches.find((branch) => branch.isMain) ?? branches[0])?.id;
}

function resolveDefaultBranchValue(
  branches: readonly DefaultBranchOption[],
  preference: string,
  fallback: string | undefined
): string | undefined {
  const singleBranchId = getSingleBranchModeBranch(branches)?.id;
  if (singleBranchId) return singleBranchId;

  if (
    preference !== ALL_BRANCH_STOCK_SCOPE_VALUE &&
    branches.some((branch) => branch.id === preference)
  ) {
    return preference;
  }

  return fallback;
}

function useStockBranchScopePreference() {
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

  return resolveDefaultBranchValue(
    branches,
    preference,
    resolveMainOrFirstBranchId(branches)
  );
}

export function useDefaultBranchScope(
  branches: readonly DefaultBranchOption[],
  allBranchesValue: string = ALL_BRANCH_STOCK_SCOPE_VALUE
): string {
  const preference = useStockBranchScopePreference();

  return (
    resolveDefaultBranchValue(branches, preference, allBranchesValue) ??
    allBranchesValue
  );
}

export function useSingleBranchMode(options?: { enabled?: boolean }) {
  const activeClinicData = clinicHooks.useGetActiveClinicSelection().data;
  const activeClinicId = activeClinicData?.id ?? '';
  const isEnabled = Boolean(activeClinicId) && (options?.enabled ?? true);
  const branchesQuery = branchHooks.useGetBranchCollection(
    isEnabled ? { clinicId: activeClinicId } : undefined,
    { enabled: isEnabled }
  );
  const branches = branchesQuery.data ?? [];
  const singleBranch = getSingleBranchModeBranch(branches);

  return {
    branches,
    branchesQuery,
    singleBranch,
    isSingleBranchMode:
      Boolean(singleBranch) || activeClinicData?.branchesCount === 1
  };
}
