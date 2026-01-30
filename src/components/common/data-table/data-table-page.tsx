import { useEffect } from 'react';

import type {
  DataTableAction,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import type { Icon } from '@phosphor-icons/react';
import type { ColumnDef, SortingState } from '@tanstack/react-table';

import { DataTableActionBar } from './data-table-action-bar';
import { DataTableCore } from './data-table-core';
import { DataTablePagination } from './data-table-pagination';
import { DataTableTabs } from './data-table-tabs';
import { useDataTable } from '@/hooks/common/data-table';
import { cn } from '@/utils/common';

interface DataTablePageLabels {
  allTabLabel?: string;
  entriesKey?: string;
  entriesIcon?: Icon;
  previousLabel?: string;
  nextLabel?: string;
  documentsKey?: string;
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
  /** Fields to search in for local search (used when no backend search via onSearchChange) */
  searchFields?: (keyof TData)[];
  /** Initial sorting state for server-side sorting */
  initialSorting?: SortingState;
  /** Callback when sorting changes - use for server-side sorting */
  onSortingChange?: (sorting: SortingState) => void;
}

export function DataTablePage<
  TData,
  TValue = unknown,
  TTab extends string = string
>(props: DataTablePageProps<TData, TValue, TTab>) {
  const dataTable = useDataTable({
    columns: props.columns,
    data: props.data,
    tabs: props.tabs,
    pageSize: props.pageSize,
    initialTabFilter: props.tabFilter,
    onVisibleRowsChange: props.onVisibleRowsChange,
    customFilterFn: props.customFilterFn,
    searchFields: props.searchFields,
    initialSorting: props.initialSorting,
    onSortingChange: props.onSortingChange
  });
  const {
    tabFilter: dataTableTabFilter,
    handleTabChange: dataTableHandleTabChange
  } = dataTable;
  const hasTabs = Boolean(props.tabs);
  const handleTabChange = (value: string) => {
    if (value === dataTableTabFilter) {
      return;
    }
    dataTableHandleTabChange(value);
    props.onTabFilterChange?.(value as TTab);
  };
  useEffect(() => {
    if (!hasTabs) {
      return;
    }
    const nextTab = props.tabFilter ?? 'all';
    if (nextTab === dataTableTabFilter) {
      return;
    }
    dataTableHandleTabChange(nextTab);
  }, [dataTableHandleTabChange, dataTableTabFilter, hasTabs, props.tabFilter]);
  return (
    <div
      className={cn(
        'flex flex-col h-full w-full overflow-hidden px-4 pb-4',
        props.containerClassName
      )}
    >
      {props.tabs && (
        <DataTableTabs
          dataTable={{ ...dataTable, handleTabChange }}
          tabs={props.tabs.tabs}
          allLabel={props.labels?.allTabLabel}
          tabMinWidth={props.tabs.tabMinWidth}
          tabMaxWidth={props.tabs.tabMaxWidth}
        />
      )}
      <div className="mt-2 md:mt-4 max-md:mb-1 shrink-0">
        <DataTableActionBar
          dataTable={dataTable}
          action={props.action}
          entriesKey={props.labels?.entriesKey}
          entriesIcon={props.labels?.entriesIcon}
          searchPlaceholder={props.labels?.searchPlaceholder}
          onSearchChange={props.onSearchChange}
        />
      </div>
      <div className="mt-3 md:mt-6 flex-1 min-h-0">
        <DataTableCore
          dataTable={dataTable}
          emptyTitle={props.labels?.emptyTitle}
          emptyDescription={props.labels?.emptyDescription}
          emptyIcon={props.labels?.emptyIcon}
          onRowClick={props.onRowClick}
          onRowHover={props.onRowHover}
        />
      </div>
      <div className="shrink-0 mt-auto">
        <DataTablePagination
          dataTable={dataTable}
          previousLabel={props.labels?.previousLabel}
          nextLabel={props.labels?.nextLabel}
          documentsKey={props.labels?.documentsKey}
        />
      </div>
    </div>
  );
}
