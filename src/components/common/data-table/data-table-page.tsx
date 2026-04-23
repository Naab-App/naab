import type { MouseEvent, PointerEvent, ReactNode } from 'react';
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
import type {
  ColumnDef,
  SortingState,
  VisibilityState
} from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { DataTableActionBar } from '@/components/common/data-table/data-table-action-bar';
import { DataTableCore } from '@/components/common/data-table/data-table-core';
import { DataTablePagination } from '@/components/common/data-table/data-table-pagination';
import { DataTableTabs } from '@/components/common/data-table/data-table-tabs';
import { InfiniteScrollSentinel } from '@/components/common/data-table/infinite-scroll-sentinel';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { TableLoadingOverlay } from '@/components/common/table-loading-overlay';
import type { UseAdvancedFiltersReturn } from '@/hooks/common/advanced-filters';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import { useColumnSettings } from '@/hooks/common/column-settings';
import {
  type ServerPaginationConfig,
  useDataTable
} from '@/hooks/common/data-table';
import { useMobileInfiniteScroll } from '@/hooks/common/mobile-infinite-scroll';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useTableAdvancedFilters } from '@/hooks/common/table-advanced-filters';
import { useConnectionStore } from '@/stores/connection';
import { useDialogsStore } from '@/stores/dialogs/store';
import { usePageCapabilitiesStore } from '@/stores/page-capabilities';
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
    event: MouseEvent<HTMLTableRowElement> | PointerEvent<HTMLTableRowElement>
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
  clientSortedColumnIds?: string[];
  serverSideTabs?: boolean;
  serverSideSearch?: boolean;
  filterFields?: FilterFieldDefinition[];
  savedFiltersFeature?: string;
  advancedFilters?: UseAdvancedFiltersReturn;
  minVisibleColumns?: number;
  minVisibleRows?: number;
  rowHeight?: number;
  highlightedRowId?: string;
  getRowId?: (row: TData) => string;
  onHighlightHandled?: () => void;
  searchResetToken?: string;
}

const DEFAULT_TABLE_ROW_HEIGHT = 45;
const TABLE_HEADER_HEIGHT = 50;
const tableDataSnapshotCache = new Map<string, unknown[]>();
/** Last non-empty `props.data` per `tableId` while the table had rows (used during refetch gaps). */
const lastNonEmptyRowsByTableId = new Map<string, unknown[]>();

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
  const { t } = useTranslation();
  const { isMobile } = useBreakpoint();
  const registerDataTablePage = usePageCapabilitiesStore(
    (state) => state.registerDataTablePage
  );
  const unregisterDataTablePage = usePageCapabilitiesStore(
    (state) => state.unregisterDataTablePage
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
      usePageCapabilitiesStore.getState().dataTableFocusSearch?.();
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
      usePageCapabilitiesStore
        .getState()
        .dataTableTogglePageSizeSelector?.();
    },
    {
      enabled: areTableShortcutsEnabled,
      preventDefault: true,
      ignoreInputs: true
    }
  );

  const defaultPageSize = props.pageSize ?? 10;
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  // Use OR (not ??): refetch sets isFetching true while isLoading is often false; and ?? would
  // wrongly prefer isFetching when it is explicitly false while isLoading is still true.
  const isDataFetching =
    (props.isFetching ?? false) || (props.isLoading ?? false);
  const sharedStableData =
    props.tableId && tableDataSnapshotCache.has(props.tableId)
      ? (tableDataSnapshotCache.get(props.tableId) as TData[])
      : undefined;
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

  if (props.tableId && props.data.length > 0) {
    lastNonEmptyRowsByTableId.set(props.tableId, [...props.data]);
  }

  const displayDataFromScroll = mobileScroll.displayData;
  const lastNonEmptyForTable =
    props.tableId && isDataFetching
      ? (lastNonEmptyRowsByTableId.get(props.tableId) as TData[] | undefined)
      : undefined;
  const snapshotCacheForTable =
    props.tableId && isDataFetching && tableDataSnapshotCache.has(props.tableId)
      ? (tableDataSnapshotCache.get(props.tableId) as TData[])
      : undefined;
  const effectiveData =
    displayDataFromScroll.length > 0
      ? displayDataFromScroll
      : lastNonEmptyForTable && lastNonEmptyForTable.length > 0
        ? lastNonEmptyForTable
        : snapshotCacheForTable && snapshotCacheForTable.length > 0
          ? snapshotCacheForTable
          : displayDataFromScroll;

  const stableDataRef = useRef<TData[]>(sharedStableData ?? effectiveData);

  if (!isDataFetching || effectiveData.length > 0) {
    stableDataRef.current = effectiveData;
    if (props.tableId) {
      if (effectiveData.length > 0 || !isDataFetching) {
        tableDataSnapshotCache.set(props.tableId, effectiveData);
      }
    }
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

  const rawTableData = shouldHoldData ? stableData : effectiveData;

  const hasExternalAdvancedFilters = Boolean(props.advancedFilters);
  const internalFilters = useTableAdvancedFilters(
    props.columns,
    rawTableData,
    hasExternalAdvancedFilters ? [] : props.filterFields,
    props.savedFiltersFeature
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
  const columnVisibility = useMemo<VisibilityState | undefined>(() => {
    if (!props.tableId || columnSettings.isLoading) {
      return undefined;
    }

    return columnSettings.columnVisibility;
  }, [
    props.tableId,
    columnSettings.columnVisibility,
    columnSettings.isLoading
  ]);
  const columnOrder = useMemo<string[] | undefined>(() => {
    if (!props.tableId || columnSettings.isLoading) {
      return undefined;
    }

    const seenColumnIds = new Set(columnSettings.columnOrder);
    const fullColumnOrder = [...columnSettings.columnOrder];

    for (const column of props.columns) {
      const columnId = getColumnId(column);
      if (!columnId || seenColumnIds.has(columnId)) {
        continue;
      }

      seenColumnIds.add(columnId);
      fullColumnOrder.push(columnId);
    }

    return fullColumnOrder;
  }, [
    props.tableId,
    props.columns,
    columnSettings.columnOrder,
    columnSettings.isLoading
  ]);

  const dataTable = useDataTable({
    columns: props.columns,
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
    columnSortMapping: props.columnSortMapping,
    clientSortedColumnIds: props.clientSortedColumnIds,
    columnVisibility,
    columnOrder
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
      wasMobileRef.current = isMobile;

      return;
    }

    const wasMobile = wasMobileRef.current;
    wasMobileRef.current = isMobile;

    if (isMobile) {
      if (dataTable.pageSize !== mobileScroll.effectivePageSize) {
        setDataTablePageSize(mobileScroll.effectivePageSize);
      }

      return;
    }

    if (wasMobile && !isMobile) {
      setDataTablePageSize(defaultPageSize);
    }
  }, [
    isMobile,
    setDataTablePageSize,
    props.serverPagination,
    defaultPageSize,
    dataTable.pageSize,
    mobileScroll.effectivePageSize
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
  const shouldHideInitialEmptyState =
    shouldShowLoadingState && tableData.length === 0;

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
  const shouldRenderPagination = !isMobile && dataTable.pageCount > 1;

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
    onRowClick,
    isRowClickable,
    shouldIgnoreRowClick,
    getRowClassName,
    isRowExpanded,
    canExpand: canExpandRow,
    renderExpandedRow,
    onRowHover,
    onColumnReorder: tableId ? columnSettings.reorderColumns : undefined,
    highlightedRowId: activeHighlightedRowId,
    highlightVersion,
    getRowId: props.getRowId
  };

  return (
    <div
      className={cn(
        'flex flex-col h-full min-h-0 w-full overflow-hidden px-4 pb-0 md:pb-4',
        props.containerClassName
      )}
      aria-busy={isDataFetching}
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
          isLoading={isInitialLoading}
          isFetching={isDataFetching}
        />
      </div>
      <div
        ref={scrollContainerRef}
        className={cn(
          'mt-3 md:mt-6 flex-1 min-h-0 relative',
          isMobile && 'overflow-auto scrollbar-hidden'
        )}
      >
        <>
          <div
            className={cn(
              'absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-background/40 transition-opacity duration-300 ease-out',
              shouldShowLoadingState
                ? 'opacity-100'
                : 'pointer-events-none opacity-0'
            )}
            aria-hidden={!shouldShowLoadingState}
          >
            <LoadingSpinner color="primary" size="xs" removePadding />
            <span className="sr-only">{t('common.tooltips.loading')}</span>
          </div>
          <div
            className={cn(
              'h-full transition-opacity duration-300 ease-out',
              isMobile && 'h-auto',
              shouldShowLoadingState && 'pointer-events-none opacity-0',
              !shouldShowLoadingState && 'opacity-100',
              isTableBusy && 'opacity-90'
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
              suppressRowInteractions={isTableBusy}
              containerClassName={
                isMobile ? 'h-auto overflow-visible' : undefined
              }
            />
          </div>
          <TableLoadingOverlay isActive={isTableBusy} />
          {isMobile && (
            <InfiniteScrollSentinel
              sentinelRef={mobileScroll.sentinelRef}
              isLoading={mobileScroll.isLoadingMore}
              hasMore={mobileScroll.hasMore}
            />
          )}
        </>
      </div>
      {shouldRenderPagination && (
        <div
          className={cn(
            'shrink-0 mt-auto transition-opacity duration-300 ease-out',
            shouldShowLoadingState && 'pointer-events-none opacity-60',
            isTableBusy && 'pointer-events-none'
          )}
        >
          <DataTablePagination
            dataTable={dataTable}
            labels={tableLabels}
            isLoading={isDataFetching}
          />
        </div>
      )}
    </div>
  );
}

export const DataTablePage = memo(
  DataTablePageInner
) as typeof DataTablePageInner;
