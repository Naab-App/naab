import type { DataTableTab } from '@/@types/common/data-table';

import { Tabs } from '@/components/common/custom-tabs';
import type { DataTableHook } from '@/hooks/common/data-table';

interface DataTableTabsProps<TData> {
  dataTable: DataTableHook<TData>;
  tabs: DataTableTab[];
  allLabel?: string;
}

interface DataTableTabsComponentProps<TData> {
  props: DataTableTabsProps<TData>;
}

export function DataTableTabs<TData>(
  props: DataTableTabsComponentProps<TData>
) {
  const tabsProps = props.props;

  const commonTabsProps = {
    tabs: tabsProps.tabs,
    activeTab: tabsProps.dataTable.tabFilter,
    onTabChange: tabsProps.dataTable.handleTabChange,
    allLabel: tabsProps.allLabel,
    showAllTab: true
  };

  return <Tabs props={commonTabsProps} />;
}
