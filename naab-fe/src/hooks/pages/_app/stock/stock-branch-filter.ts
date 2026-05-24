import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import type { StockFiltersHook } from '@/hooks/pages/_app/stock/stock-filters';
import { ALL_BRANCH_STOCK_SCOPE_VALUE } from '@/stores/stock-branch-scope';

interface StockBranchFilterHookOptions {
  stockFilters: StockFiltersHook;
}

export function useStockBranchFilter(props: StockBranchFilterHookOptions) {
  const { t } = useTranslation();
  const { isMobile } = useBreakpoint();
  const allBranchesLabel = t('stock.filters.allBranches');
  const selectBranchPlaceholder = t('stock.filters.selectBranch');

  const selectedBranchLabel = useMemo(() => {
    if (
      props.stockFilters.branchScopeForSelect === ALL_BRANCH_STOCK_SCOPE_VALUE
    ) {
      return allBranchesLabel;
    }

    const branch = props.stockFilters.branches.find(
      (item) => item.id === props.stockFilters.branchScopeForSelect
    );

    return branch?.name ?? selectBranchPlaceholder;
  }, [
    allBranchesLabel,
    props.stockFilters.branchScopeForSelect,
    props.stockFilters.branches,
    selectBranchPlaceholder
  ]);

  return {
    isMobile,
    allBranchesLabel,
    selectBranchPlaceholder,
    selectedBranchLabel,
    value: props.stockFilters.branchScopeForSelect,
    onValueChange: props.stockFilters.handleBranchChange,
    branches: props.stockFilters.branches
  };
}
