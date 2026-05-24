import { BuildingsIcon } from '@phosphor-icons/react';
import { TruncateText } from '@/components/common/truncate-text';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import type { StockFiltersHook } from '@/hooks/pages/_app/stock/stock-filters';
import { useStockBranchFilter } from '@/hooks/pages/_app/stock/stock-branch-filter';
import { ALL_BRANCH_STOCK_SCOPE_VALUE } from '@/stores/stock-branch-scope';

interface StockBranchFilterProps {
  stockFilters: StockFiltersHook;
  disabled?: boolean;
}

export function StockBranchFilter(props: StockBranchFilterProps) {
  const branchFilter = useStockBranchFilter(props);

  return (
    <Select
      value={branchFilter.value}
      onValueChange={branchFilter.onValueChange}
      disabled={props.disabled}
    >
      <SelectTrigger
        disabled={props.disabled}
        className={
          branchFilter.isMobile
            ? 'h-9 w-9 px-0 items-center justify-center shrink-0 [&>svg:last-child]:hidden'
            : 'min-w-40 max-w-[200px] [&>span:first-child]:min-w-0 [&>span:first-child]:flex-1'
        }
      >
        {branchFilter.isMobile ? (
          <BuildingsIcon className="size-4" weight="bold" />
        ) : (
          <SelectValue placeholder={branchFilter.selectBranchPlaceholder}>
            <TruncateText className="min-w-0 flex-1 text-start">
              {branchFilter.selectedBranchLabel}
            </TruncateText>
          </SelectValue>
        )}
      </SelectTrigger>
      <SelectContent align="end" className="max-w-[200px]">
        <SelectItem
          value={ALL_BRANCH_STOCK_SCOPE_VALUE}
          itemLabel={branchFilter.allBranchesLabel}
        >
          <TruncateText className="w-fit max-w-fit text-start">
            {branchFilter.allBranchesLabel}
          </TruncateText>
        </SelectItem>
        {branchFilter.branches.map((branch) => (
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
