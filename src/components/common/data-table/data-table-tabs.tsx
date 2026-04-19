import { useCallback } from 'react';
import type { DataTableTabsConfig } from '@/@types/common/data-table';
import { Tabs } from '@/components/common/custom-tabs';
import type { DataTableHook } from '@/hooks/common/data-table';

interface DataTableTabsProps<TData> {
  dataTable: DataTableHook<TData>;
  tabsConfig: DataTableTabsConfig<TData>;
  onTabHover?: (value: string) => void;
  onTabPrefetch?: (value: string) => Promise<void>;
  allLabel?: string;
}

export function DataTableTabs<TData>(props: DataTableTabsProps<TData>) {
  const { dataTable, tabsConfig, onTabHover, allLabel } = props;
  const activeTab = dataTable.tabFilter;
  const onTabChange = dataTable.handleTabChange;

  const handleTabHover = useCallback(
    (value: string) => {
      onTabHover?.(value);
    },
    [onTabHover]
  );

  const handleTabChange = useCallback(
    (value: string) => {
      if (value === activeTab) {
        return;
      }
      onTabChange(value);
    },
    [activeTab, onTabChange]
  );

  return (
    <Tabs
      tabs={tabsConfig.tabs}
      activeTab={activeTab}
      onTabChange={handleTabChange}
      onTabHover={handleTabHover}
      allLabel={allLabel}
      tabMinWidth={tabsConfig.tabMinWidth}
      tabMaxWidth={tabsConfig.tabMaxWidth}
      showAllTab
    />
  );
}
