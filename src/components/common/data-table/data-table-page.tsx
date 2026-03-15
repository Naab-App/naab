import type { MouseEvent, ReactNode } from 'react';
import {
  memo,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import type { FilterFieldDefinition } from '@/@types/common/advanced-filters';
import type {
  DataTableAction,
  DataTableRowActionsConfig,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import type { Icon } from '@phosphor-icons/react';
import { useHotkey } from '@tanstack/react-hotkeys';
import type { ColumnDef, SortingState } from '@tanstack/react-table';
import { DataTableActionBar } from '@/components/common/data-table/data-table-action-bar';
import { DataTableCore } from '@/components/common/data-table/data-table-core';
import { DataTablePagination } from '@/components/common/data-table/data-table-pagination';
import { DataTableSkeleton } from '@/components/common/data-table/data-table-skeleton';
import { DataTableTabs } from '@/components/common/data-table/data-table-tabs';
import { InfiniteScrollSentinel } from '@/components/common/data-table/infinite-scroll-sentinel';
import { TableLoadingOverlay } from '@/components/common/table-loading-overlay';
import {
  type ServerPaginationConfig,
  useDataTable
} from '@/hooks/common/data-table';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import type { UseAdvancedFiltersReturn } from '@/hooks/common/use-advanced-filters';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import { useColumnSettings } from '@/hooks/common/use-column-settings';
import { useInitialSkeleton } from '@/hooks/common/use-initial-skeleton';
import {
  MOBILE_CLIENT_PAGE_SIZE,
  useMobileInfiniteScroll
} from '@/hooks/common/use-mobile-infinite-scroll';
import { useTableAdvancedFilters } from '@/hooks/common/use-table-advanced-filters';
import { useConnectionStore } from '@/stores/connection';
import { useDataTablePageStore } from '@/stores/data-table-page';
import { useDialogsStore } from '@/stores/dialogs/store';
import { cn } from '@/utils/common/cn';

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
  isRowClickable?: (row: TData) => boolean;
  shouldIgnoreRowClick?: (
    row: TData,
    event: MouseEvent<HTMLTableRowElement>
  ) => boolean;
  getRowClassName?: (row: TData) => string;
  isRowExpanded?: (row: TData) => boolean;
  canExpand?: (row: TData) => boolean;
  renderExpandedRow?: (row: TData, colSpan: number) => ReactNode;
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
  columnSortMapping?: ColumnSortMapping;
  serverSideTabs?: boolean;
  serverSideSearch?: boolean;
  filterFields?: FilterFieldDefinition[];
  advancedFilters?: UseAdvancedFiltersReturn;
  minVisibleColumns?: number;
  minVisibleRows?: number;
  rowHeight?: number;
  highlightedRowId?: string;
  getRowId?: (row: TData) => string;
  onHighlightHandled?: () => void;
  searchResetToken?: string;
  showInitialSkeleton?: boolean;
}

const DEFAULT_TABLE_ROW_HEIGHT = 45;
const TABLE_HEADER_HEIGHT = 50;

function getColumnId<TData, TValue>(column: ColumnDef<TData, TValue>): string {
  if ('accessorKey' in column && column.accessorKey) {
    return String(column.accessorKey);
  }
  if ('id' in column && column.id) {
    return column.id;
  }

  return '';
}

function DataTablePageInner<
  TData,
  TValue = unknown,
  TTab extends string = string
>(props: DataTablePageProps<TData, TValue, TTab>) {
  const { isMobile } = useBreakpoint();
  const registerDataTablePage = useDataTablePageStore(
    (state) => state.register
  );
  const unregisterDataTablePage = useDataTablePageStore(
    (state) => state.unregister
  );
  const hasConnectionIssue = useConnectionStore((state) =>
    Boolean(state.issue)
  );
  const isCommandPaletteOpen = useDialogsStore((state) =>
    state.isOpen('commandPalette')
  );
  const areTableShortcutsEnabled = !hasConnectionIssue && !isCommandPaletteOpen;

  useEffect(() => {
    registerDataTablePage();

    return unregisterDataTablePage;
  }, [registerDataTablePage, unregisterDataTablePage]);

  useHotkey(
    'Mod+F',
    () => {
      const dialogsStore = useDialogsStore.getState();
      if (dialogsStore.hasOpenDialogs()) {
        dialogsStore.closeAll();
      }
      useDataTablePageStore.getState().focusSearch?.();
    },
    {
      enabled: areTableShortcutsEnabled,
      preventDefault: true,
      ignoreInputs: false
    }
  );

  useHotkey(
    'Mod+/',
    () => {
      const dialogsStore = useDialogsStore.getState();
      if (dialogsStore.hasOpenDialogs()) {
        dialogsStore.closeAll();
      }
      useDataTablePageStore.getState().togglePageSizeSelector?.();
    },
    {
      enabled: areTableShortcutsEnabled,
      preventDefault: true,
      ignoreInputs: true
    }
  );

  const defaultPageSize = props.pageSize ?? 10;
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const isDataFetching = props.isFetching ?? props.isLoading ?? false;
  const handledHighlightIdRef = useRef<string | null>(null);
  const highlightTimeoutRef = useRef<number | null>(null);
  const [activeHighlightedRowId, setActiveHighlightedRowId] = useState<
    string | undefined
  >();
  const [highlightVersion, setHighlightVersion] = useState(0);

  const mobileScroll = useMobileInfiniteScroll({
    data: props.data,
    isMobile,
    isFetching: isDataFetching,
    pageSize: defaultPageSize,
    serverPagination: props.serverPagination,
    scrollContainerRef
  });

  const effectiveData = mobileScroll.displayData;
  const stableDataRef = useRef<TData[]>(effectiveData);

  if (!isDataFetching || effectiveData.length > 0) {
    stableDataRef.current = effectiveData;
  }

  const stableData = stableDataRef.current;
  const hasStableData = stableData.length > 0;
  const hasIncomingData = effectiveData.length > 0;
  const isInitialLoading = isDataFetching && !hasStableData && !hasIncomingData;

  const hasTabs = Boolean(props.tabs);
  const hasControlledTabs = hasTabs && typeof props.tabFilter !== 'undefined';

  const shouldHoldData =
    isDataFetching &&
    !isInitialLoading &&
    props.data.length === 0 &&
    stableData.length > 0 &&
    !mobileScroll.isLoadingMore;
  const hasVisibleTableData = stableData.length > 0 || effectiveData.length > 0;
  const isTableBusy =
    isDataFetching &&
    !isInitialLoading &&
    hasVisibleTableData &&
    !mobileScroll.isLoadingMore;

  const MIN_BUSY_DISPLAY_MS = 400;
  const [delayedBusy, setDelayedBusy] = useState(false);
  const busyShownAtRef = useRef<number | null>(null);

  useEffect(() => {
    if (isTableBusy) {
      busyShownAtRef.current = Date.now();
      setDelayedBusy(true);
    } else if (delayedBusy) {
      const elapsed = busyShownAtRef.current
        ? Date.now() - busyShownAtRef.current
        : 0;
      const remaining = Math.max(0, MIN_BUSY_DISPLAY_MS - elapsed);
      const timeout = setTimeout(() => {
        setDelayedBusy(false);
        busyShownAtRef.current = null;
      }, remaining);

      return () => clearTimeout(timeout);
    }
  }, [isTableBusy, delayedBusy]);

  const rawTableData = shouldHoldData ? stableData : effectiveData;

  const hasExternalAdvancedFilters = Boolean(props.advancedFilters);
  const internalFilters = useTableAdvancedFilters(
    props.columns,
    rawTableData,
    hasExternalAdvancedFilters ? [] : props.filterFields
  );
  const tableData = hasExternalAdvancedFilters
    ? rawTableData
    : internalFilters.data;
  const advancedFilters =
    props.advancedFilters ?? internalFilters.advancedFilters;
  const minVisibleRows = Math.max(props.minVisibleRows ?? 0, 0);
  const effectiveRowHeight = Math.max(
    props.rowHeight ?? DEFAULT_TABLE_ROW_HEIGHT,
    1
  );
  const minVisibleDataRows =
    minVisibleRows > 0 && tableData.length > 0
      ? Math.min(tableData.length, minVisibleRows)
      : 0;
  const tableContentMinHeight =
    !isMobile && minVisibleDataRows > 0
      ? TABLE_HEADER_HEIGHT + minVisibleDataRows * effectiveRowHeight
      : undefined;

  const columnSettings = useColumnSettings({
    tableId: props.tableId ?? 'default',
    columns: props.columns as ColumnDef<TData, unknown>[],
    minVisibleColumns: props.minVisibleColumns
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
    pageSize: mobileScroll.effectivePageSize,
    initialTabFilter: props.tabFilter,
    onVisibleRowsChange: props.onVisibleRowsChange,
    customFilterFn: props.customFilterFn,
    searchFields: props.searchFields,
    initialSorting: props.initialSorting,
    onSortingChange: props.onSortingChange,
    serverPagination: mobileScroll.effectiveServerPagination,
    serverSideTabs: props.serverSideTabs,
    serverSideSearch: props.serverSideSearch,
    columnSortMapping: props.columnSortMapping
  });

  const {
    currentPage,
    goToPage,
    pageSize,
    setPageSize: setDataTablePageSize,
    setSearchQuery,
    table
  } = dataTable;

  useEffect(() => {
    if (!props.searchResetToken) {
      return;
    }

    setSearchQuery('');
    props.onSearchChange?.('');
  }, [props.onSearchChange, props.searchResetToken, setSearchQuery]);
  const wasMobileRef = useRef(isMobile);

  useEffect(() => {
    if (props.serverPagination) {
      return;
    }

    const wasMobile = wasMobileRef.current;
    wasMobileRef.current = isMobile;

    if (isMobile) {
      if (dataTable.pageSize !== MOBILE_CLIENT_PAGE_SIZE) {
        setDataTablePageSize(MOBILE_CLIENT_PAGE_SIZE);
      }

      return;
    }

    if (wasMobile && dataTable.pageSize === MOBILE_CLIENT_PAGE_SIZE) {
      setDataTablePageSize(defaultPageSize);
    }
  }, [
    isMobile,
    setDataTablePageSize,
    props.serverPagination,
    defaultPageSize,
    dataTable.pageSize
  ]);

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
    isInitialLoading && stableData.length === 0 && effectiveData.length === 0;
  const shouldShowInitialSkeleton = useInitialSkeleton({
    enabled: props.showInitialSkeleton
  });
  const shouldShowTableSkeleton =
    shouldShowInitialSkeleton || shouldShowLoadingState;
  const shouldHideInitialEmptyState =
    shouldShowTableSkeleton && tableData.length === 0;

  const MIN_LOADING_DISPLAY_MS = 400;
  const [delayedShowLoading, setDelayedShowLoading] = useState(
    shouldShowTableSkeleton
  );
  const loadingShownAtRef = useRef<number | null>(null);

  useEffect(() => {
    if (shouldShowTableSkeleton) {
      loadingShownAtRef.current = Date.now();
      setDelayedShowLoading(true);
    } else {
      const elapsed = loadingShownAtRef.current
        ? Date.now() - loadingShownAtRef.current
        : 0;
      const remaining = Math.max(0, MIN_LOADING_DISPLAY_MS - elapsed);
      const timeout = setTimeout(() => setDelayedShowLoading(false), remaining);

      return () => clearTimeout(timeout);
    }
  }, [shouldShowTableSkeleton]);
  const tabsConfig = props.tabs;
  const tableLabels = props.labels;
  const tableAction = props.action;
  const onSearchChange = props.onSearchChange;
  const customFilter = props.customFilter;
  const tableId = props.tableId;
  const rowActions = props.rowActions;
  const onRowClick = props.onRowClick;
  const onRowHover = props.onRowHover;
  const onTabPrefetch = props.onTabPrefetch;
  const isRowClickable = props.isRowClickable;
  const shouldIgnoreRowClick = props.shouldIgnoreRowClick;
  const getRowClassName = props.getRowClassName;
  const isRowExpanded = props.isRowExpanded;
  const canExpandRow = props.canExpand;
  const renderExpandedRow = props.renderExpandedRow;

  useEffect(() => {
    if (!props.highlightedRowId) {
      handledHighlightIdRef.current = null;

      return;
    }
    if (!props.getRowId) {
      return;
    }

    const allRows = table.getPrePaginationRowModel().rows;
    const targetIndex = allRows.findIndex(
      (row) => props.getRowId?.(row.original) === props.highlightedRowId
    );

    if (targetIndex < 0) {
      return;
    }

    if (!isMobile) {
      const targetPage = Math.floor(targetIndex / Math.max(pageSize, 1)) + 1;

      if (currentPage !== targetPage) {
        goToPage(targetPage);

        return;
      }
    }

    if (handledHighlightIdRef.current === props.highlightedRowId) {
      return;
    }

    handledHighlightIdRef.current = props.highlightedRowId;
    setActiveHighlightedRowId(props.highlightedRowId);
    setHighlightVersion((previous) => previous + 1);
    props.onHighlightHandled?.();
  }, [
    currentPage,
    goToPage,
    isMobile,
    pageSize,
    props.getRowId,
    props.highlightedRowId,
    props.onHighlightHandled,
    table
  ]);

  useEffect(() => {
    if (!activeHighlightedRowId) {
      return;
    }

    if (highlightTimeoutRef.current !== null) {
      window.clearTimeout(highlightTimeoutRef.current);
    }

    highlightTimeoutRef.current = window.setTimeout(() => {
      setActiveHighlightedRowId((current) =>
        current === activeHighlightedRowId ? undefined : current
      );
      highlightTimeoutRef.current = null;
    }, 2200);

    return () => {
      if (highlightTimeoutRef.current !== null) {
        window.clearTimeout(highlightTimeoutRef.current);
        highlightTimeoutRef.current = null;
      }
    };
  }, [activeHighlightedRowId, highlightVersion]);

  const dataTableCoreProps = {
    dataTable,
    labels: tableLabels,
    rowActions,
    onRowClick: delayedBusy ? undefined : onRowClick,
    isRowClickable,
    shouldIgnoreRowClick,
    getRowClassName,
    isRowExpanded,
    canExpand: canExpandRow,
    renderExpandedRow,
    onRowHover: delayedBusy ? undefined : onRowHover,
    onColumnReorder: tableId ? columnSettings.reorderColumns : undefined,
    highlightedRowId: activeHighlightedRowId,
    highlightVersion,
    getRowId: props.getRowId
  };
  const skeletonRowCount = Math.max(
    props.minVisibleRows ?? Math.min(defaultPageSize, 8),
    4
  );

  return (
    <div
      className={cn(
        'flex flex-col h-full min-h-0 w-full overflow-hidden px-4 pb-0 md:pb-4',
        props.containerClassName
      )}
      aria-busy={isDataFetching || delayedShowLoading}
    >
      {tabsConfig && (
        <DataTableTabs
          dataTable={{
            ...dataTable,
            tabFilter: hasControlledTabs
              ? ((props.tabFilter as string | undefined) ?? 'all')
              : dataTable.tabFilter,
            handleTabChange
          }}
          onTabPrefetch={
            onTabPrefetch
              ? async (value) => {
                  await onTabPrefetch?.(value as TTab);
                }
              : undefined
          }
          tabsConfig={tabsConfig}
          allLabel={tableLabels?.allTabLabel}
        />
      )}
      <div className="mt-2 md:mt-4 max-md:mb-1 shrink-0">
        <DataTableActionBar
          dataTable={dataTable}
          action={tableAction}
          entriesKey={tableLabels?.entriesKey}
          entriesIcon={tableLabels?.entriesIcon}
          searchPlaceholder={tableLabels?.searchPlaceholder}
          onSearchChange={onSearchChange}
          customFilter={customFilter}
          columnSettings={tableId ? columnSettings : undefined}
          advancedFilters={advancedFilters}
          isLoading={delayedShowLoading}
        />
      </div>
      <div
        ref={scrollContainerRef}
        className={cn(
          'mt-3 md:mt-6 flex-1 min-h-0 relative',
          isMobile && 'overflow-y-auto scrollbar-hidden'
        )}
      >
        <>
          {delayedShowLoading ? (
            <div
              className={cn('h-full transition-opacity duration-300 ease-out', isMobile && 'h-auto')}
              style={
                tableContentMinHeight
                  ? {
                      minHeight: `min(100%, ${tableContentMinHeight}px)`
                    }
                  : undefined
              }
            >
              <DataTableSkeleton
                table={table}
                rowCount={skeletonRowCount}
                rowHeight={effectiveRowHeight}
                actionsColumnWidth={rowActions?.actionsColumnWidth}
                containerClassName={
                  isMobile ? 'h-auto overflow-y-visible' : undefined
                }
              />
            </div>
          ) : (
            <div
              className={cn(
                'h-full transition-opacity duration-300 ease-out',
                isMobile && 'h-auto',
                delayedBusy && 'opacity-80 pointer-events-none'
              )}
              style={
                tableContentMinHeight
                  ? {
                      minHeight: `min(100%, ${tableContentMinHeight}px)`
                    }
                  : undefined
              }
            >
              <DataTableCore
                {...dataTableCoreProps}
                hideEmptyState={shouldHideInitialEmptyState}
                containerClassName={
                  isMobile ? 'h-auto overflow-y-visible' : undefined
                }
              />
            </div>
          )}
          <TableLoadingOverlay isActive={delayedBusy && !delayedShowLoading} />
          {isMobile && (
            <InfiniteScrollSentinel
              sentinelRef={mobileScroll.sentinelRef}
              isLoading={mobileScroll.isLoadingMore}
              hasMore={mobileScroll.hasMore}
            />
          )}
        </>
      </div>
      {!isMobile && (
        <div
          className={cn(
            'shrink-0 mt-auto transition-opacity duration-300 ease-out',
            delayedShowLoading && 'pointer-events-none opacity-60',
            delayedBusy && 'pointer-events-none'
          )}
        >
          <DataTablePagination dataTable={dataTable} labels={tableLabels} />
        </div>
      )}
    </div>
  );
}

export const DataTablePage = memo(
  DataTablePageInner
) as typeof DataTablePageInner;
