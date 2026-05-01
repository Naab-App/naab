import { Tabs } from '@/components/common/custom-tabs';
import type { DataTablePageResult } from '@/hooks/common/data-table-page';

interface DataTableTabsProps<TData> {
  dataTablePage: DataTablePageResult<TData>;
  onTabHover?: (value: string) => void;
}

export function DataTableTabs<TData>(props: DataTableTabsProps<TData>) {
  const { labels, tabsConfig, tabsDataTable } = props.dataTablePage;

  if (!tabsConfig) {
    return null;
  }

  const activeTab = tabsDataTable.tabFilter;

  return (
    <Tabs
      tabs={tabsConfig.tabs}
      activeTab={activeTab}
      onTabChange={(value) => {
        if (value !== activeTab) tabsDataTable.handleTabChange(value);
      }}
      onTabHover={props.onTabHover}
      allLabel={labels?.allTabLabel}
      tabMinWidth={tabsConfig.tabMinWidth}
      tabMaxWidth={tabsConfig.tabMaxWidth}
      showAllTab
    />
  );
}
