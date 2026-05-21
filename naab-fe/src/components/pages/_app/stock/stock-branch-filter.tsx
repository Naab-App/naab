import { useMemo } from 'react';
import { BuildingsIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import type { StockFiltersHook } from '@/hooks/pages/_app/stock/stock-filters';
import { ALL_BRANCH_STOCK_SCOPE_VALUE } from '@/stores/stock-branch-scope';

interface StockBranchFilterProps {
  stockFilters: StockFiltersHook;
  disabled?: boolean;
}

export function StockBranchFilter(props: StockBranchFilterProps) {
  const { t } = useTranslation();
  const { isMobile } = useBreakpoint();
  const allBranchesLabel = t('stock.filters.allBranches');
  const selectedBranchLabel = useMemo(() => {
    if (
      props.stockFilters.branchScopeForSelect === ALL_BRANCH_STOCK_SCOPE_VALUE
    ) {
      return allBranchesLabel;
    }

    const branch = props.stockFilters.branches.find(
      (item) => item.id === props.stockFilters.branchScopeForSelect
    );

    return branch?.name ?? t('stock.filters.selectBranch');
  }, [
    allBranchesLabel,
    props.stockFilters.branchScopeForSelect,
    props.stockFilters.branches,
    t
  ]);

  if (isMobile) {
    return (
      <Select
        value={props.stockFilters.branchScopeForSelect}
        onValueChange={props.stockFilters.handleBranchChange}
        disabled={props.disabled}
      >
        <SelectTrigger
          disabled={props.disabled}
          className="h-9 w-9 px-0 items-center justify-center shrink-0 [&>svg:last-child]:hidden"
        >
          <BuildingsIcon className="size-4" weight="bold" />
        </SelectTrigger>
        <SelectContent align="end" className="max-w-[200px]">
          <SelectItem
            value={ALL_BRANCH_STOCK_SCOPE_VALUE}
            itemLabel={allBranchesLabel}
          >
            <TruncateText className="w-fit max-w-fit text-start">
              {allBranchesLabel}
            </TruncateText>
          </SelectItem>
          {props.stockFilters.branches.map((branch) => (
            <SelectItem
              key={branch.id}
              value={branch.id}
              itemLabel={branch.name}
            >
              <TruncateText className="w-fit max-w-fit text-start">
                {branch.name}
              </TruncateText>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  }

  return (
    <Select
      value={props.stockFilters.branchScopeForSelect}
      onValueChange={props.stockFilters.handleBranchChange}
      disabled={props.disabled}
    >
      <SelectTrigger
        disabled={props.disabled}
        className="min-w-40 max-w-[200px] [&>span:first-child]:min-w-0 [&>span:first-child]:flex-1"
      >
        <SelectValue placeholder={t('stock.filters.selectBranch')}>
          <TruncateText className="min-w-0 flex-1 text-start">
            {selectedBranchLabel}
          </TruncateText>
        </SelectValue>
      </SelectTrigger>
      <SelectContent align="end" className="max-w-[200px]">
        <SelectItem
          value={ALL_BRANCH_STOCK_SCOPE_VALUE}
          itemLabel={allBranchesLabel}
        >
          <TruncateText className="w-fit max-w-fit text-start">
            {allBranchesLabel}
          </TruncateText>
        </SelectItem>
        {props.stockFilters.branches.map((branch) => (
          <SelectItem key={branch.id} value={branch.id} itemLabel={branch.name}>
            <TruncateText className="w-fit max-w-fit text-start">
              {branch.name}
            </TruncateText>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
