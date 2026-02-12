import { useEffect, useLayoutEffect, useMemo, useState } from 'react';

import type { Icon } from '@phosphor-icons/react';
import type { ColumnDef, SortingState } from '@tanstack/react-table';

import type { FilterFieldDefinition } from '@/@types/common/advanced-filters';
import type {
  DataTableAction,
  DataTableRowActionsConfig,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { TableLoadingOverlay } from '@/components/common/table-loading-overlay';
import {
  type ServerPaginationConfig,
  useDataTable
} from '@/hooks/common/data-table';
import { useAdvancedFilters } from '@/hooks/common/use-advanced-filters';
import { useColumnSettings } from '@/hooks/common/use-column-settings';
import { useDataTablePageStore } from '@/stores/data-table-page';
import { cn } from '@/utils/common';

import { DataTableActionBar } from './data-table-action-bar';
import { DataTableCore } from './data-table-core';
import { DataTablePagination } from './data-table-pagination';
import { DataTableTabs } from './data-table-tabs';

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
  isFetching?: boolean;
  isLoading?: boolean;
  tabs?: DataTableTabsConfig<TData>;
  action?: DataTableAction;
  rowActions?: DataTableRowActionsConfig<TData>;
  pageSize?: number;
  labels?: DataTablePageLabels;
  onRowClick?: (row: TData) => void;
  onRowHover?: (row: TData) => void;
  onVisibleRowsChange?: (rows: TData[]) => void;
  onSearchChange?: (value: string) => void;
  containerClassName?: string;
  tabFilter?: TTab;
  onTabFilterChange?: (value: TTab) => void;
  onTabPrefetch?: (value: TTab) => Promise<void>;
  customFilterFn?: (item: TData, filterValue: string) => boolean;
  customFilter?: React.ReactNode;
  searchFields?: (keyof TData)[];
  initialSorting?: SortingState;
  onSortingChange?: (sorting: SortingState) => void;
  serverPagination?: ServerPaginationConfig;
  filterFields?: FilterFieldDefinition[];
}


function getColumnId<TData, TValue>(column: ColumnDef<TData, TValue>): string {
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
  const registerDataTablePage = useDataTablePageStore(
    (state) => state.register
  );
  const unregisterDataTablePage = useDataTablePageStore(
    (state) => state.unregister
  );

  useEffect(() => {
    registerDataTablePage();
    return unregisterDataTablePage;
  }, [registerDataTablePage, unregisterDataTablePage]);

  const isDataFetching = props.isFetching ?? props.isLoading ?? false;
  const [stableData, setStableData] = useState<TData[]>(props.data);

  const hasTabs = Boolean(props.tabs);
  const hasControlledTabs = hasTabs && typeof props.tabFilter !== 'undefined';

  useEffect(() => {
    // Keep a stable snapshot so we can avoid flashing the empty state
    // while new table data is being fetched.
    if (!isDataFetching || props.data.length > 0) {
      setStableData(props.data);
    }
  }, [isDataFetching, props.data]);

  const shouldHoldData =
    isDataFetching && props.data.length === 0 && stableData.length > 0;
  const rawTableData = shouldHoldData ? stableData : props.data;

  const advancedFilters = useAdvancedFilters({
    fields: props.filterFields ?? []
  });

  const tableData = useMemo(() => {
    if (!advancedFilters.isActive || !props.filterFields?.length) {
      return rawTableData;
    }
    return advancedFilters.filterData(rawTableData);
  }, [
    rawTableData,
    advancedFilters.isActive,
    advancedFilters.filterData,
    props.filterFields?.length,
    advancedFilters
  ]);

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
    data: tableData,
    tabs: props.tabs,
    pageSize: props.pageSize,
    initialTabFilter: props.tabFilter,
    onVisibleRowsChange: props.onVisibleRowsChange,
    customFilterFn: props.customFilterFn,
    searchFields: props.searchFields,
    initialSorting: props.initialSorting,
    onSortingChange: props.onSortingChange,
    serverPagination: props.serverPagination
  });
  const {
    tabFilter: dataTableTabFilter,
    handleTabChange: dataTableHandleTabChange
  } = dataTable;

  const handleTabChange = (value: string) => {
    const currentTab = hasControlledTabs
      ? ((props.tabFilter as string | undefined) ?? 'all')
      : dataTableTabFilter;
    if (value === currentTab) {
      return;
    }

    if (hasControlledTabs) {
      props.onTabFilterChange?.(value as TTab);
      return;
    }

    dataTableHandleTabChange(value);
    props.onTabFilterChange?.(value as TTab);
  };

  useLayoutEffect(() => {
    if (!hasControlledTabs) {
      return;
    }
    if (shouldHoldData) {
      return;
    }
    const nextTab = (props.tabFilter as string | undefined) ?? 'all';
    if (nextTab === dataTableTabFilter) {
      return;
    }
    dataTableHandleTabChange(nextTab);
  }, [
    dataTableHandleTabChange,
    dataTableTabFilter,
    hasControlledTabs,
    props.tabFilter,
    shouldHoldData
  ]);

  const shouldShowLoadingState =
    isDataFetching && stableData.length === 0 && props.data.length === 0;

  return (
    <div
      className={cn(
        'flex flex-col h-full min-h-0 w-full overflow-hidden px-4 pb-4',
        props.containerClassName
      )}
      aria-busy={isDataFetching}
    >
      {props.tabs && (
        <DataTableTabs
          dataTable={{
            ...dataTable,
            tabFilter: hasControlledTabs
              ? ((props.tabFilter as string | undefined) ?? 'all')
              : dataTable.tabFilter,
            handleTabChange
          }}
          tabs={props.tabs.tabs}
          onTabPrefetch={
            props.onTabPrefetch
              ? async (value) => {
                  await props.onTabPrefetch?.(value as TTab);
                }
              : undefined
          }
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
          advancedFilters={
            props.filterFields?.length ? advancedFilters : undefined
          }
        />
      </div>
      <div className="mt-3 md:mt-6 flex-1 min-h-0 relative">
        {shouldShowLoadingState ? (
          <div className="flex h-full items-center justify-center rounded-xl bg-background/40 animate-in fade-in duration-200">
            <LoadingSpinner color="primary" size="xs" removePadding />
            <span className="sr-only">Loading</span>
          </div>
        ) : (
          <>
            <div
              className={cn(
                'h-full transition-opacity duration-300 ease-out',
                shouldHoldData && 'opacity-40 pointer-events-none'
              )}
            >
              <DataTableCore
                dataTable={dataTable}
                emptyTitle={props.labels?.emptyTitle}
                emptyDescription={props.labels?.emptyDescription}
                emptyIcon={props.labels?.emptyIcon}
                rowActions={props.rowActions}
                onRowClick={shouldHoldData ? undefined : props.onRowClick}
                onRowHover={shouldHoldData ? undefined : props.onRowHover}
                onColumnReorder={
                  props.tableId ? columnSettings.reorderColumns : undefined
                }
              />
            </div>
            <TableLoadingOverlay isActive={shouldHoldData} />
          </>
        )}
      </div>
      <div
        className={cn(
          'shrink-0 mt-auto transition-opacity duration-200',
          shouldShowLoadingState && 'pointer-events-none opacity-50',
          shouldHoldData && 'pointer-events-none'
        )}
      >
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
