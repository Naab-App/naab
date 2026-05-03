import { useEffect, useMemo } from 'react';
import { hooks as branchesHooks } from '@/lib/convex/data/branches';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useDefaultBranchId } from '@/hooks/common/default-branch';

export type StockFiltersHook = ReturnType<typeof useStockFilters>;

export function useStockFilters() {
  const navigate = useNavigate();
  const { branchId, category, tab, vendor } = useSearch({
    from: '/_app/stock'
  });
  const branchesQuery = branchesHooks.useGetBranches({
    isActive: true
  });

  const branches = useMemo(() => {
    return branchesQuery.data?.data ?? [];
  }, [branchesQuery.data?.data]);

  const defaultBranchId = useDefaultBranchId(branches);

  useEffect(() => {
    if (!branchId && defaultBranchId) {
      navigate({
        to: '/stock',
        search: {
          tab,
          category,
          vendor,
          branchId: defaultBranchId
        },
        replace: true
      });
    }
  }, [branchId, category, defaultBranchId, navigate, tab, vendor]);

  const handleBranchChange = (value: string) => {
    navigate({
      to: '/stock',
      search: {
        tab,
        category,
        vendor,
        branchId: value
      }
    });
  };

  return {
    branches,
    selectedBranchId: branchId ?? defaultBranchId,
    isSingleBranchMode:
      (branchesQuery.data?.meta.total ?? branches.length) === 1,
    handleBranchChange
  };
}
