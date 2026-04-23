import { useEffect, useMemo } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { useQuery } from '@/lib/convex/convex-react-bindings';
import { useNavigate, useSearch } from '@tanstack/react-router';

export type StockFiltersHook = ReturnType<typeof useStockFilters>;

export function useStockFilters() {
  const navigate = useNavigate();
  const { branchId, category, tab, vendor } = useSearch({
    from: '/_app/stock'
  });

  const authedQuerySkip = useConvexAuthedQuerySkip();
  const branchesData = useQuery(
    convexApi.branches.listPage,
    authedQuerySkip ? 'skip' : { isActive: true }
  );

  const branches = useMemo(() => {
    return branchesData?.data ?? [];
  }, [branchesData?.data]);

  const defaultBranchId = useMemo(() => {
    if (branches.length === 0) return undefined;
    const mainBranch = branches.find((b) => b.isMain);

    return mainBranch?.id ?? branches[0]?.id;
  }, [branches]);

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
    handleBranchChange
  };
}
