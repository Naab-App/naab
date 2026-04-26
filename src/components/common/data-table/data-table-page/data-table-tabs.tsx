import { Tabs } from '@/components/common/custom-tabs';
import type { DataTablePageResult } from '@/hooks/common/data-table-page';

interface DataTableTabsProps<TData> {
  dataTablePage: DataTablePageResult<TData>;
  onTabHover?: (value: string) => void;
}

export function DataTableTabs<TData>({
  dataTablePage,
  onTabHover
}: DataTableTabsProps<TData>) {
  const tabsConfig = dataTablePage.tabsConfig;
  const dataTable = dataTablePage.tabsDataTable;
  const allLabel = dataTablePage.labels?.allTabLabel;

  if (!tabsConfig) {
    return null;
  }

  const activeTab = dataTable.tabFilter;

  return (
    <Tabs
      tabs={tabsConfig.tabs}
      activeTab={activeTab}
      onTabChange={(value) => {
        if (value !== activeTab) dataTable.handleTabChange(value);
      }}
      onTabHover={onTabHover}
      allLabel={allLabel}
      tabMinWidth={tabsConfig.tabMinWidth}
      tabMaxWidth={tabsConfig.tabMaxWidth}
      showAllTab
    />
  );
}
