import { useCallback, useLayoutEffect, useMemo } from 'react';
import type { DataTableTabsConfig } from '@/@types/common/data-table';
import type { DataTableHook } from '@/hooks/common/data-table';

interface UseDataTablePageTabsProps<TData, TTab extends string> {
  dataLength: number;
  dataTable: DataTableHook<TData>;
  onTabFilterChange?: (value: TTab) => void;
  showLoading: boolean;
  tabFilter?: TTab;
  tabs?: DataTableTabsConfig<TData>;
}

interface UseDataTablePageTabsResult<TData> {
  activeTabFilter: string;
  hasControlledTabs: boolean;
  tabsDataTable: DataTableHook<TData>;
}

export function useDataTablePageTabs<TData, TTab extends string = string>(
  props: UseDataTablePageTabsProps<TData, TTab>
): UseDataTablePageTabsResult<TData> {
  const hasControlledTabs =
    !!props.tabs && props.tabFilter !== undefined;
  const {
    tabFilter: dataTableTabFilter,
    handleTabChange: syncDataTableTabFilter
  } = props.dataTable;
  const handleTabChange = useCallback(
    (value: string) => {
      const currentTab = hasControlledTabs
        ? ((props.tabFilter as string | undefined) ?? 'all')
        : props.dataTable.tabFilter;
      if (value === currentTab) {
        return;
      }
      if (hasControlledTabs) {
        props.onTabFilterChange?.(value as TTab);

        return;
      }
      props.dataTable.handleTabChange(value);
      props.onTabFilterChange?.(value as TTab);
    },
    [hasControlledTabs, props.dataTable, props.onTabFilterChange, props.tabFilter]
  );

  useLayoutEffect(() => {
    if (!hasControlledTabs || (props.showLoading && props.dataLength === 0)) {
      return;
    }
    const nextTab = (props.tabFilter as string | undefined) ?? 'all';
    if (nextTab !== dataTableTabFilter) {
      syncDataTableTabFilter(nextTab);
    }
  }, [
    dataTableTabFilter,
    hasControlledTabs,
    props.dataLength,
    props.showLoading,
    props.tabFilter,
    syncDataTableTabFilter
  ]);

  const activeTabFilter =
    (props.tabFilter as string | undefined) ?? props.dataTable.tabFilter;
  const tabsDataTable = useMemo(
    () => ({
      ...props.dataTable,
      tabFilter: hasControlledTabs
        ? ((props.tabFilter as string | undefined) ?? 'all')
        : props.dataTable.tabFilter,
      handleTabChange
    }),
    [handleTabChange, hasControlledTabs, props.dataTable, props.tabFilter]
  );

  return { activeTabFilter, hasControlledTabs, tabsDataTable };
}
