import { useEffect, useMemo } from 'react';

import { api } from '@/api';
import { useNavigate, useSearch } from '@tanstack/react-router';

export type StockFiltersHook = ReturnType<typeof useStockFilters>;

export function useStockFilters() {
  const navigate = useNavigate();
  const { branchId } = useSearch({ from: '/_app/stock' });

  const { data: branchesData } = api.branches.useGetBranches(
    { isActive: true },
    { staleTime: 5 * 60 * 1000 }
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
        search: (prev) => ({ ...prev, branchId: defaultBranchId }),
        replace: true
      });
    }
  }, [branchId, defaultBranchId, navigate]);

  const handleBranchChange = (value: string) => {
    navigate({
      to: '/stock',
      search: (prev) => ({ ...prev, branchId: value })
    });
  };

  return {
    branches,
    selectedBranchId: branchId ?? defaultBranchId,
    handleBranchChange
  };
}
