import type { AdvancedFiltersResultHook } from '@/hooks/common/advanced-filters';
import type { ServerPaginationConfig } from '@/hooks/common/data-table';
import type { TableSortHook } from '@/hooks/common/sorting';

interface TablePageChromeSource<TSortBy extends string = string> {
  advancedFilters: AdvancedFiltersResultHook;
  onSearchChange: (value: string) => void;
  isSourceEmpty?: boolean;
  isError: boolean;
  refetch: () => void;
  tableSort: TableSortHook<TSortBy>;
  serverPagination?: ServerPaginationConfig;
}

export function pickTablePageChrome<TSortBy extends string>(
  tablePage: TablePageChromeSource<TSortBy>
) {
  return {
    advancedFilters: tablePage.advancedFilters,
    onSearchChange: tablePage.onSearchChange,
    isSourceEmpty: tablePage.isSourceEmpty,
    isError: tablePage.isError,
    onRetry: tablePage.refetch,
    tableSort: tablePage.tableSort,
    serverPagination: tablePage.serverPagination
  };
}
