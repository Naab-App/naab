import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef
} from 'react';
import type { DataTableCoreProps } from '@/@types/common/components/data-table/data-table-core';
import type {
  DataTablePageProps,
  DataTablePageResult
} from '@/@types/common/components/data-table/data-table-page';
import { useHotkey } from '@tanstack/react-hotkeys';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import { useColumnSettings } from '@/hooks/common/column-settings';
import { useDataTable } from '@/hooks/common/data-table';
import { useDataTablePageHighlight } from '@/hooks/common/data-table-page-highlight';
import { useDataTablePageSelection } from '@/hooks/common/data-table-page-selection';
import { useMobileInfiniteScroll } from '@/hooks/common/mobile-infinite-scroll';
import { useTableAdvancedFilters } from '@/hooks/common/table-advanced-filters';
import { useHasConnectionIssue } from '@/hooks/core/online-status';
import { useDialogsStore } from '@/stores/dialogs/store';
import { usePageCapabilitiesStore } from '@/stores/page-capabilities';
import { getTableColumnIdOrEmpty } from '@/utils/common/table-column-id';

const DEFAULT_TABLE_ROW_HEIGHT = 45;
const TABLE_HEADER_HEIGHT = 50;

function useRetainedTableData<TData>(
  data: TData[],
  isLoading: boolean
): TData[] {
  const retained = useRef(data);
  if (!isLoading) {
    retained.current = data;

    return data;
  }
  if (data.length > 0 && retained.current.length === 0) {
    retained.current = data;
  }

  return retained.current.length > 0 ? retained.current : data;
}

function runTableShortcut(callback: () => void) {
  const dialogsStore = useDialogsStore.getState();
  if (dialogsStore.hasOpenDialogs()) dialogsStore.closeAll();
  callback();
}

const tableHotkeyOptions = (enabled: boolean, ignoreInputs: boolean) =>
  ({
    enabled,
    preventDefault: true,
    ignoreInputs,
    conflictBehavior: 'replace' as const
  }) as const;

export function useDataTablePage<
  TData,
  TValue = unknown,
  TTab extends string = string
>(props: DataTablePageProps<TData, TValue, TTab>): DataTablePageResult<TData> {
  const { isMobile } = useBreakpoint();
  const { t } = useTranslation();
  const registerDataTablePage = usePageCapabilitiesStore(
    (state) => state.registerDataTablePage
  );
  const unregisterDataTablePage = usePageCapabilitiesStore(
    (state) => state.unregisterDataTablePage
  );
  const setDataTablePageJumpTarget = usePageCapabilitiesStore(
    (state) => state.setDataTablePageJumpTarget
  );
  const clearDataTablePageJumpTarget = usePageCapabilitiesStore(
    (state) => state.clearDataTablePageJumpTarget
  );
  const hasConnectionIssue = useHasConnectionIssue();
  const isCommandPaletteOpen = useDialogsStore((state) =>
    state.isOpen('commandPalette')
  );
  const areTableShortcutsEnabled = !hasConnectionIssue && !isCommandPaletteOpen;
  const defaultPageSize = props.pageSize ?? 10;
  const isServerSideSearch =
    props.serverSideSearch ?? Boolean(props.onSearchChange);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const hasTableRows = props.data.length > 0;
  const isLoading =
    !hasTableRows &&
    ((props.isFetching ?? false) || (props.isLoading ?? false));

  useEffect(() => {
    registerDataTablePage();

    return unregisterDataTablePage;
  }, [registerDataTablePage, unregisterDataTablePage]);

  const pageCapabilities = usePageCapabilitiesStore.getState;
  useHotkey(
    'Mod+F',
    () => runTableShortcut(() => pageCapabilities().dataTableFocusSearch?.()),
    tableHotkeyOptions(areTableShortcutsEnabled, false)
  );
  useHotkey(
    { key: ',', ctrl: true },
    () =>
      runTableShortcut(() =>
        pageCapabilities().dataTableTogglePageSizeSelector?.()
      ),
    tableHotkeyOptions(areTableShortcutsEnabled, true)
  );
  useHotkey(
    { key: 'M', ctrl: true },
    () =>
      runTableShortcut(() => pageCapabilities().openDataTablePageJumpDialog()),
    tableHotkeyOptions(areTableShortcutsEnabled, true)
  );

  const mobileScroll = useMobileInfiniteScroll({
    data: props.data,
    isMobile,
    isFetching: props.isFetching ?? false,
    pageSize: defaultPageSize,
    serverPagination: props.serverPagination,
    scrollContainerRef
  });
  const displayedData = useRetainedTableData(
    mobileScroll.displayData,
    isLoading
  );
  const labels = useMemo(
    () => ({
      ...props.labels,
      criteriaEmptyTitle:
        props.labels?.criteriaEmptyTitle ??
        t('common.dataTable.criteriaEmptyTitle'),
      criteriaEmptyDescription:
        props.labels?.criteriaEmptyDescription ??
        t('common.dataTable.criteriaEmptyDescription'),
      errorTitle: props.labels?.errorTitle ?? t('common.dataTable.errorTitle'),
      errorDescription:
        props.labels?.errorDescription ??
        t('common.dataTable.errorDescription'),
      retryLabel: props.labels?.retryLabel ?? t('common.dataTable.retry')
    }),
    [props.labels, t]
  );
  const action = useMemo(() => {
    if (!props.action || !props.actionPermission) return props.action;

    return {
      ...props.action,
      permission: props.action.permission ?? props.actionPermission
    };
  }, [props.action, props.actionPermission]);

  const showLoading = isLoading && !mobileScroll.isLoadingMore;
  const hasControlledTabs = !!props.tabs && props.tabFilter !== undefined;
  const hasExternalAdvancedFilters = !!props.advancedFilters;
  const internalFilters = useTableAdvancedFilters(
    props.columns,
    displayedData,
    hasExternalAdvancedFilters ? [] : props.filterFields,
    props.savedFiltersFeature
  );
  const tableData = hasExternalAdvancedFilters
    ? displayedData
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
    columns: props.columns as ColumnDef<TData, unknown>[]
  });
  const columnOrder = useMemo<string[] | undefined>(() => {
    if (!props.tableId || columnSettings.isLoading) return undefined;

    const seen = new Set(columnSettings.columnOrder);
    const order = [...columnSettings.columnOrder];
    for (const column of props.columns) {
      const columnId = getTableColumnIdOrEmpty(column);
      if (columnId && !seen.has(columnId)) {
        seen.add(columnId);
        order.push(columnId);
      }
    }

    return order;
  }, [
    props.tableId,
    props.columns,
    columnSettings.columnOrder,
    columnSettings.isLoading
  ]);
  const dataTable = useDataTable({
    columns: props.columns,
    data: displayedData,
    tabs: props.tabs,
    pageSize: mobileScroll.effectivePageSize,
    initialTabFilter: props.tabFilter,
    customFilterFn: props.customFilterFn,
    advancedFilterData: hasExternalAdvancedFilters
      ? undefined
      : internalFilters.advancedFilterData,
    searchFields: props.searchFields,
    initialSorting: props.initialSorting,
    onSortingChange: props.onSortingChange,
    serverPagination: mobileScroll.effectiveServerPagination,
    manualTabFilter: props.manualTabFilter ?? props.serverSideTabs,
    serverSideSearch: isServerSideSearch,
    columnSortMapping: props.columnSortMapping,
    clientSortedColumnIds: props.clientSortedColumnIds,
    columnOrder
  });
  const {
    currentPage,
    goToPage,
    pageCount,
    pageSize,
    setPageSize: setDataTablePageSize,
    setSearchQuery,
    table
  } = dataTable;
  const wasMobileRef = useRef(isMobile);
  const visibleRows = table.getRowModel().rows;
  const { selectionState, selectionActions } = useDataTablePageSelection({
    selection: props.selection,
    tableData,
    visibleRows
  });
  const {
    activeHighlightedRowId,
    shouldSuppressHighlightedRowTransition,
    highlightVersion
  } = useDataTablePageHighlight({
    highlightedRowId: props.highlightedRowId,
    getRowId: props.getRowId,
    instantHighlightedRowEntry: props.instantHighlightedRowEntry,
    onHighlightHandled: props.onHighlightHandled,
    isMobile,
    pageSize,
    currentPage,
    goToPage,
    table
  });

  useEffect(() => {
    if (!props.searchResetToken) return;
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
    if (wasMobile && !isMobile) setDataTablePageSize(defaultPageSize);
  }, [
    isMobile,
    setDataTablePageSize,
    props.serverPagination,
    defaultPageSize,
    dataTable.pageSize,
    mobileScroll.effectivePageSize
  ]);

  useEffect(() => {
    setDataTablePageJumpTarget({ currentPage, pageCount, goToPage });

    return clearDataTablePageJumpTarget;
  }, [
    currentPage,
    goToPage,
    pageCount,
    setDataTablePageJumpTarget,
    clearDataTablePageJumpTarget
  ]);

  const activeTabFilter = hasControlledTabs
    ? ((props.tabFilter as string | undefined) ?? 'all')
    : dataTable.tabFilter;

  const handleTabChange = useCallback(
    (value: string) => {
      if (value === activeTabFilter) return;
      if (hasControlledTabs) {
        props.onTabFilterChange?.(value as TTab);

        return;
      }
      dataTable.handleTabChange(value);
      props.onTabFilterChange?.(value as TTab);
    },
    [activeTabFilter, dataTable, hasControlledTabs, props.onTabFilterChange]
  );

  useLayoutEffect(() => {
    if (!hasControlledTabs || (showLoading && props.data.length === 0)) {
      return;
    }
    if (activeTabFilter !== dataTable.tabFilter) {
      dataTable.handleTabChange(activeTabFilter);
    }
  }, [
    activeTabFilter,
    dataTable,
    hasControlledTabs,
    props.data.length,
    showLoading
  ]);
  const hasServerSideCriteria =
    (isServerSideSearch && dataTable.searchQuery.trim().length > 0) ||
    ((props.manualTabFilter || props.serverSideTabs) &&
      activeTabFilter !== 'all') ||
    (hasExternalAdvancedFilters && (advancedFilters?.isActive ?? false));
  const isSourceEmpty =
    props.isSourceEmpty ??
    (hasServerSideCriteria ? false : displayedData.length === 0);
  const hasTableLoadError =
    (props.isError ?? false) && tableData.length === 0 && !showLoading;
  const emptyStateKind = hasTableLoadError
    ? 'error'
    : isSourceEmpty
      ? 'source-empty'
      : 'criteria-empty';
  const coreProps = useMemo<DataTableCoreProps<TData>>(
    () => ({
      dataTable: {
        table: dataTable.table,
        tableRenderState: dataTable.tableRenderState
      },
      labels,
      isSourceEmpty,
      emptyStateKind,
      onRetry: hasTableLoadError ? props.onRetry : undefined,
      rowActions: props.rowActions,
      onRowClick: props.onRowClick,
      isRowClickable: props.isRowClickable,
      shouldIgnoreRowClick: props.shouldIgnoreRowClick,
      getRowClassName: props.getRowClassName,
      isRowExpanded: props.isRowExpanded,
      canExpand: props.canExpand,
      renderExpandedRow: props.renderExpandedRow,
      onRowHover: props.onRowHover,
      onColumnReorder: props.tableId
        ? columnSettings.reorderColumns
        : undefined,
      selection: selectionState,
      highlightedRowId: activeHighlightedRowId,
      highlightedRowClassName: props.highlightedRowClassName,
      suppressHighlightedRowTransition: shouldSuppressHighlightedRowTransition,
      highlightVersion,
      getRowId: props.getRowId,
      hideEmptyState: showLoading && tableData.length === 0,
      suppressRowInteractions: showLoading,
      containerClassName: isMobile ? 'h-auto overflow-visible' : undefined
    }),
    [
      activeHighlightedRowId,
      columnSettings.reorderColumns,
      dataTable.table,
      dataTable.tableRenderState,
      emptyStateKind,
      hasTableLoadError,
      highlightVersion,
      isMobile,
      isSourceEmpty,
      labels,
      props.canExpand,
      props.getRowClassName,
      props.getRowId,
      props.highlightedRowClassName,
      props.isRowClickable,
      props.isRowExpanded,
      props.onRetry,
      props.onRowClick,
      props.onRowHover,
      props.renderExpandedRow,
      props.rowActions,
      props.shouldIgnoreRowClick,
      props.tableId,
      selectionState,
      shouldSuppressHighlightedRowTransition,
      showLoading,
      tableData.length
    ]
  );

  return {
    action,
    advancedFilters,
    columnSettings: props.tableId ? columnSettings : undefined,
    containerClassName: props.containerClassName,
    coreProps,
    customFilter: props.customFilter,
    hideSearch: props.hideSearch ?? false,
    dataTable,
    hasMoreRows: mobileScroll.hasMore,
    isError: props.isError ?? false,
    isLoading,
    isLoadingMore: mobileScroll.isLoadingMore,
    isMobile,
    labels,
    onSearchChange: props.onSearchChange,
    onRetry: props.onRetry,
    scrollContainerRef,
    sentinelRef: mobileScroll.sentinelRef,
    selectionActions,
    shouldRenderPagination: !isMobile,
    showLoading,
    tableContentMinHeight,
    tabsConfig: props.tabs,
    tabsDataTable: { ...dataTable, tabFilter: activeTabFilter, handleTabChange }
  };
}
