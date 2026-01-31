import { useEffect, useMemo } from 'react';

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
import { useColumnSettings } from '@/hooks/common/use-column-settings';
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
  tableId?: string;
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
  customFilter?: React.ReactNode;
  searchFields?: (keyof TData)[];
  initialSorting?: SortingState;
  onSortingChange?: (sorting: SortingState) => void;
}

function getColumnId<TData, TValue>(
  column: ColumnDef<TData, TValue>
): string {
  if ('accessorKey' in column && column.accessorKey) {
    return String(column.accessorKey);
  }
  if ('id' in column && column.id) {
    return column.id;
  }
  return '';
}

export function DataTablePage<
  TData,
  TValue = unknown,
  TTab extends string = string
>(props: DataTablePageProps<TData, TValue, TTab>) {
  const columnSettings = useColumnSettings({
    tableId: props.tableId ?? 'default',
    columns: props.columns as ColumnDef<TData, unknown>[]
  });

  const orderedColumns = useMemo(() => {
    if (!props.tableId || columnSettings.isLoading) {
      return props.columns;
    }

    const columnMap = new Map(
      props.columns.map((col) => [getColumnId(col), col])
    );

    const settingsColumnIds = new Set(
      columnSettings.columns.map((col) => col.id)
    );

    const orderedCols: ColumnDef<TData, TValue>[] = [];

    for (const setting of columnSettings.columns) {
      if (!setting.visible) {
        continue;
      }
      const col = columnMap.get(setting.id);
      if (col) {
        orderedCols.push(col);
      }
    }

    for (const col of props.columns) {
      const colId = getColumnId(col);
      if (colId === 'actions') {
        orderedCols.push(col);
      } else if (!settingsColumnIds.has(colId)) {
        orderedCols.push(col);
      }
    }

    return orderedCols;
  }, [
    props.tableId,
    props.columns,
    columnSettings.columns,
    columnSettings.isLoading
  ]);

  const dataTable = useDataTable({
    columns: orderedColumns,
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
          customFilter={props.customFilter}
          columnSettings={props.tableId ? columnSettings : undefined}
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
