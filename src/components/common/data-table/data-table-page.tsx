import { useEffect } from 'react';

import type {
  DataTableAction,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import type { Icon } from '@phosphor-icons/react';
import type { ColumnDef } from '@tanstack/react-table';

import { DataTableActionBar } from './data-table-action-bar';
import { DataTableCore } from './data-table-core';
import { DataTablePagination } from './data-table-pagination';
import { DataTableTabs } from './data-table-tabs';
import { useDataTable } from '@/hooks/common/data-table';
import { cn } from '@/utils/common';

interface DataTablePageLabels {
  allTabLabel?: string;
  entriesLabel?: string;
  entriesIcon?: Icon;
  previousLabel?: string;
  nextLabel?: string;
  documentsLabel?: string;
  documentsSingularLabel?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyIcon?: React.ElementType;
  searchPlaceholder?: string;
}

interface DataTablePageProps<TData, TValue, TTab extends string = string> {
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
  tabs?: DataTableTabsConfig<TData>;
  action?: DataTableAction;
  pageSize?: number;
  labels?: DataTablePageLabels;
  onRowClick?: (row: TData) => void;
  onRowHover?: (row: TData) => void;
  onVisibleRowsChange?: (rows: TData[]) => void;
  onSearchChange?: (value: string) => void;
  containerClassName?: string;
  tabFilter?: TTab;
  onTabFilterChange?: (value: TTab) => void;
  customFilterFn?: (item: TData, filterValue: string) => boolean;
}

interface DataTablePageComponentProps<
  TData,
  TValue,
  TTab extends string = string
> {
  props: DataTablePageProps<TData, TValue, TTab>;
}

export function DataTablePage<
  TData,
  TValue = unknown,
  TTab extends string = string
>(props: DataTablePageComponentProps<TData, TValue, TTab>) {
  const pageProps = props.props;

  const dataTable = useDataTable({
    columns: pageProps.columns,
    data: pageProps.data,
    tabs: pageProps.tabs,
    pageSize: pageProps.pageSize,
    initialTabFilter: pageProps.tabFilter,
    onVisibleRowsChange: pageProps.onVisibleRowsChange,
    customFilterFn: pageProps.customFilterFn
  });

  const hasTabs = Boolean(pageProps.tabs);

  const handleTabChange = (value: string) => {
    if (value === dataTable.tabFilter) {
      return;
    }
    dataTable.handleTabChange(value);
    pageProps.onTabFilterChange?.(value as TTab);
  };

  useEffect(() => {
    if (!hasTabs) {
      return;
    }
    const nextTab = pageProps.tabFilter ?? 'all';
    if (nextTab === dataTable.tabFilter) {
      return;
    }
    dataTable.handleTabChange(nextTab);
  }, [
    dataTable.handleTabChange,
    dataTable.tabFilter,
    hasTabs,
    pageProps.tabFilter
  ]);

  const tabsProps = {
    dataTable: { ...dataTable, handleTabChange },
    tabs: pageProps.tabs?.tabs || [],
    allLabel: pageProps.labels?.allTabLabel
  };

  const actionBarProps = {
    dataTable,
    action: pageProps.action,
    entriesLabel: pageProps.labels?.entriesLabel,
    entriesIcon: pageProps.labels?.entriesIcon,
    searchPlaceholder: pageProps.labels?.searchPlaceholder,
    onSearchChange: pageProps.onSearchChange
  };

  const coreProps = {
    dataTable,
    emptyTitle: pageProps.labels?.emptyTitle,
    emptyDescription: pageProps.labels?.emptyDescription,
    emptyIcon: pageProps.labels?.emptyIcon,
    onRowClick: pageProps.onRowClick,
    onRowHover: pageProps.onRowHover
  };

  const paginationProps = {
    dataTable,
    previousLabel: pageProps.labels?.previousLabel,
    nextLabel: pageProps.labels?.nextLabel,
    documentsLabel: pageProps.labels?.documentsLabel,
    documentsSingularLabel: pageProps.labels?.documentsSingularLabel
  };

  return (
    <div
      className={cn(
        'flex flex-col h-full w-full p-4 md:p-6 !pt-0',
        pageProps.containerClassName
      )}
    >
      {pageProps.tabs && <DataTableTabs props={tabsProps} />}
      <div className="mt-4">
        <DataTableActionBar props={actionBarProps} />
      </div>
      <div className="mt-6">
        <DataTableCore props={coreProps} />
      </div>
      <DataTablePagination props={paginationProps} />
    </div>
  );
}
