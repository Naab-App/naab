import {
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import type { DataTableCoreProps } from '@/@types/common/components/data-table/data-table-core';
import type { DataTablePageProps } from '@/@types/common/components/data-table/data-table-page';
import type { DataTableTabsConfig } from '@/@types/common/data-table';
import { useHotkey } from '@tanstack/react-hotkeys';
import type { ColumnDef, VisibilityState } from '@tanstack/react-table';
import type { AdvancedFiltersResultHook } from '@/hooks/common/advanced-filters';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import type { ColumnSettingsResultHook } from '@/hooks/common/column-settings';
import { useColumnSettings } from '@/hooks/common/column-settings';
import { type DataTableHook, useDataTable } from '@/hooks/common/data-table';
import { useMobileInfiniteScroll } from '@/hooks/common/mobile-infinite-scroll';
import { useTableAdvancedFilters } from '@/hooks/common/table-advanced-filters';
import { useConnectionStore } from '@/stores/connection';
import { useDialogsStore } from '@/stores/dialogs/store';
import { usePageCapabilitiesStore } from '@/stores/page-capabilities';

const DEFAULT_TABLE_ROW_HEIGHT = 45;
const TABLE_HEADER_HEIGHT = 50;
const tableDataSnapshotCache = new Map<string, unknown[]>();
const lastNonEmptyRowsByTableId = new Map<string, unknown[]>();

export interface DataTablePageResult<TData> {
  action: DataTablePageProps<TData, unknown>['action'];
  advancedFilters: AdvancedFiltersResultHook | undefined;
  columnSettings: ColumnSettingsResultHook | undefined;
  containerClassName: string | undefined;
  coreProps: DataTableCoreProps<TData>;
  customFilter: DataTablePageProps<TData, unknown>['customFilter'];
  dataTable: DataTableHook<TData>;
  hasMoreRows: boolean;
  isDataFetching: boolean;
  isInitialLoading: boolean;
  isLoadingMore: boolean;
  isMobile: boolean;
  isTableBusy: boolean;
  labels: DataTablePageProps<TData, unknown>['labels'];
  onSearchChange: DataTablePageProps<TData, unknown>['onSearchChange'];
  scrollContainerRef: RefObject<HTMLDivElement | null>;
  sentinelRef: RefObject<HTMLDivElement | null>;
  shouldHideInitialEmptyState: boolean;
  shouldRenderPagination: boolean;
  shouldShowLoadingState: boolean;
  tableContentMinHeight: number | undefined;
  tabsConfig: DataTableTabsConfig<TData> | undefined;
  tabsDataTable: DataTableHook<TData>;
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

function getStableData<TData, TValue, TTab extends string>(
  props: DataTablePageProps<TData, TValue, TTab>,
  isDataFetching: boolean,
  displayData: TData[]
): TData[] {
  const lastNonEmptyForTable =
    props.tableId && isDataFetching
      ? (lastNonEmptyRowsByTableId.get(props.tableId) as TData[] | undefined)
      : undefined;
  const snapshotCacheForTable =
    props.tableId && isDataFetching && tableDataSnapshotCache.has(props.tableId)
      ? (tableDataSnapshotCache.get(props.tableId) as TData[])
      : undefined;

  if (displayData.length > 0) {
    return displayData;
  }
  if (lastNonEmptyForTable && lastNonEmptyForTable.length > 0) {
    return lastNonEmptyForTable;
  }
  if (snapshotCacheForTable && snapshotCacheForTable.length > 0) {
    return snapshotCacheForTable;
  }

  return displayData;
}

export function useDataTablePage<
  TData,
  TValue = unknown,
  TTab extends string = string
>(props: DataTablePageProps<TData, TValue, TTab>): DataTablePageResult<TData> {
  const { isMobile } = useBreakpoint();
  const registerDataTablePage = usePageCapabilitiesStore(
    (state) => state.registerDataTablePage
  );
  const unregisterDataTablePage = usePageCapabilitiesStore(
    (state) => state.unregisterDataTablePage
  );
  const hasConnectionIssue = useConnectionStore((state) => !!state.issue);
  const isCommandPaletteOpen = useDialogsStore((state) =>
    state.isOpen('commandPalette')
  );
  const areTableShortcutsEnabled = !hasConnectionIssue && !isCommandPaletteOpen;
  const defaultPageSize = props.pageSize ?? 10;
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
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
      usePageCapabilitiesStore.getState().dataTableTogglePageSizeSelector?.();
    },
    {
      enabled: areTableShortcutsEnabled,
      preventDefault: true,
      ignoreInputs: true
    }
  );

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

  const effectiveData = getStableData(
    props,
    isDataFetching,
    mobileScroll.displayData
  );
  const stableDataRef = useRef<TData[]>(sharedStableData ?? effectiveData);

  if (!isDataFetching || effectiveData.length > 0) {
    stableDataRef.current = effectiveData;
    if (props.tableId && (effectiveData.length > 0 || !isDataFetching)) {
      tableDataSnapshotCache.set(props.tableId, effectiveData);
    }
  }

  const stableData = stableDataRef.current;
  const hasStableData = stableData.length > 0;
  const hasIncomingData = effectiveData.length > 0;
  const isInitialLoading = isDataFetching && !hasStableData && !hasIncomingData;
  const hasTabs = !!props.tabs;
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
  const hasExternalAdvancedFilters = !!props.advancedFilters;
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
    manualTabFilter: props.manualTabFilter,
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
  const wasMobileRef = useRef(isMobile);

  useEffect(() => {
    if (!props.searchResetToken) {
      return;
    }

    setSearchQuery('');
    props.onSearchChange?.('');
  }, [props.onSearchChange, props.searchResetToken, setSearchQuery]);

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

  const handleTabChange = useCallback(
    (value: string) => {
      const currentTab = hasControlledTabs
        ? ((props.tabFilter as string | undefined) ?? 'all')
        : dataTable.tabFilter;
      if (value === currentTab) {
        return;
      }

      if (hasControlledTabs) {
        props.onTabFilterChange?.(value as TTab);

        return;
      }

      dataTable.handleTabChange(value);
      props.onTabFilterChange?.(value as TTab);
    },
    [dataTable, hasControlledTabs, props.onTabFilterChange, props.tabFilter]
  );

  useLayoutEffect(() => {
    if (!hasControlledTabs) {
      return;
    }
    if (shouldHoldData) {
      return;
    }

    const nextTab = (props.tabFilter as string | undefined) ?? 'all';
    if (nextTab === dataTable.tabFilter) {
      return;
    }

    dataTable.handleTabChange(nextTab);
  }, [dataTable, hasControlledTabs, props.tabFilter, shouldHoldData]);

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

  const shouldShowLoadingState =
    isInitialLoading && stableData.length === 0 && effectiveData.length === 0;
  const shouldHideInitialEmptyState =
    shouldShowLoadingState && tableData.length === 0;
  const shouldRenderPagination = !isMobile && dataTable.pageCount > 1;
  const tabsDataTable: DataTableHook<TData> = {
    ...dataTable,
    tabFilter: hasControlledTabs
      ? ((props.tabFilter as string | undefined) ?? 'all')
      : dataTable.tabFilter,
    handleTabChange
  };
  const coreProps: DataTableCoreProps<TData> = {
    dataTable,
    labels: props.labels,
    rowActions: props.rowActions,
    onRowClick: props.onRowClick,
    isRowClickable: props.isRowClickable,
    shouldIgnoreRowClick: props.shouldIgnoreRowClick,
    getRowClassName: props.getRowClassName,
    isRowExpanded: props.isRowExpanded,
    canExpand: props.canExpand,
    renderExpandedRow: props.renderExpandedRow,
    onRowHover: props.onRowHover,
    onColumnReorder: props.tableId ? columnSettings.reorderColumns : undefined,
    highlightedRowId: activeHighlightedRowId,
    highlightVersion,
    getRowId: props.getRowId,
    hideEmptyState: shouldHideInitialEmptyState,
    suppressRowInteractions: isTableBusy,
    containerClassName: isMobile ? 'h-auto overflow-visible' : undefined
  };

  return {
    action: props.action,
    advancedFilters,
    columnSettings: props.tableId ? columnSettings : undefined,
    containerClassName: props.containerClassName,
    coreProps,
    customFilter: props.customFilter,
    dataTable,
    hasMoreRows: mobileScroll.hasMore,
    isDataFetching,
    isInitialLoading,
    isLoadingMore: mobileScroll.isLoadingMore,
    isMobile,
    isTableBusy,
    labels: props.labels,
    onSearchChange: props.onSearchChange,
    scrollContainerRef,
    sentinelRef: mobileScroll.sentinelRef,
    shouldHideInitialEmptyState,
    shouldRenderPagination,
    shouldShowLoadingState,
    tableContentMinHeight,
    tabsConfig: props.tabs,
    tabsDataTable
  };
}
