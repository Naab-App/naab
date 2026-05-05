import { useCallback, useEffect, useMemo } from 'react';
import { hooks as branchesHooks } from '@/lib/convex/data/branches';
import { clinics as clinicHooks } from '@/lib/convex/data/clinics';
import { useNavigate, useSearch } from '@tanstack/react-router';
import {
  getPreferredBranchIdForStockActions,
  useDefaultBranchScope
} from '@/hooks/common/default-branch';
import {
  ALL_BRANCH_STOCK_SCOPE_VALUE,
  useStockBranchScopeStore
} from '@/stores/stock-branch-scope';

export type StockFiltersHook = ReturnType<typeof useStockFilters>;

export function useStockFilters() {
  const navigate = useNavigate();
  const { branchId } = useSearch({
    from: '/_app/stock'
  });
  const activeClinicData = clinicHooks.useGetActiveClinicSelection().data;
  const activeClinicId = activeClinicData?.id ?? '';
  const setStockBranchScope = useStockBranchScopeStore(
    (state) => state.setStockBranchScope
  );
  const branchesQuery = branchesHooks.useGetBranches({
    isActive: true
  });

  const branches = useMemo(() => {
    return branchesQuery.data?.data ?? [];
  }, [branchesQuery.data?.data]);

  const defaultBranchScope = useDefaultBranchScope(branches);

  const branchScopeForSelect = branchId ?? defaultBranchScope;

  const branchIdForConvexList = useMemo(() => {
    if (branchScopeForSelect === ALL_BRANCH_STOCK_SCOPE_VALUE) {
      return undefined;
    }

    return branchScopeForSelect;
  }, [branchScopeForSelect]);

  const restockTargetBranchId = useMemo(() => {
    if (branchScopeForSelect === ALL_BRANCH_STOCK_SCOPE_VALUE) {
      return getPreferredBranchIdForStockActions(branches) ?? '';
    }

    return branchScopeForSelect;
  }, [branchScopeForSelect, branches]);

  useEffect(() => {
    if (!branchId && branches.length > 0) {
      navigate({
        from: '/stock',
        to: '/stock',
        search: (prev) => ({
          ...prev,
          branchId: defaultBranchScope
        }),
        replace: true
      });
    }
  }, [branchId, branches.length, defaultBranchScope, navigate]);

  const handleBranchChange = useCallback(
    (value: string) => {
      if (activeClinicId) {
        setStockBranchScope(activeClinicId, value);
      }
      navigate({
        from: '/stock',
        to: '/stock',
        search: (prev) => ({
          ...prev,
          branchId: value
        })
      });
    },
    [activeClinicId, navigate, setStockBranchScope]
  );

  return {
    branches,
    branchScopeForSelect,
    branchIdForConvexList,
    restockTargetBranchId,
    isSingleBranchMode:
      (branchesQuery.data?.meta.total ?? branches.length) === 1,
    handleBranchChange
  };
}
