import type { DataTableTab } from '@/@types/common/data-table';

import { Tabs } from '@/components/common/custom-tabs';
import type { DataTableHook } from '@/hooks/common/data-table';

interface DataTableTabsProps<TData> {
  dataTable: DataTableHook<TData>;
  tabs: DataTableTab[];
  allLabel?: string;
  tabMinWidth?: number;
  tabMaxWidth?: number;
}

export function DataTableTabs<TData>(props: DataTableTabsProps<TData>) {
  return (
    <Tabs
      tabs={props.tabs}
      activeTab={props.dataTable.tabFilter}
      onTabChange={props.dataTable.handleTabChange}
      allLabel={props.allLabel}
      tabMinWidth={props.tabMinWidth}
      tabMaxWidth={props.tabMaxWidth}
      showAllTab
    />
  );
}
