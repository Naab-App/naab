import {
  type ReactNode,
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
import type {
  DataTableSelectionState,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import { useHotkey } from '@tanstack/react-hotkeys';
import type { ColumnDef, VisibilityState } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import type { AdvancedFiltersResultHook } from '@/hooks/common/advanced-filters';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import type { ColumnSettingsResultHook } from '@/hooks/common/column-settings';
import { useColumnSettings } from '@/hooks/common/column-settings';
import { type DataTableHook, useDataTable } from '@/hooks/common/data-table';
import { useMobileInfiniteScroll } from '@/hooks/common/mobile-infinite-scroll';
import { useTableAdvancedFilters } from '@/hooks/common/table-advanced-filters';
import { useHasConnectionIssue } from '@/hooks/core/online-status';
import { useDialogsStore } from '@/stores/dialogs/store';
import { usePageCapabilitiesStore } from '@/stores/page-capabilities';
import { getTableColumnIdOrEmpty } from '@/utils/common/table-column-id';

const DEFAULT_TABLE_ROW_HEIGHT = 45;
const TABLE_HEADER_HEIGHT = 50;

export interface DataTablePageResult<TData> {
  action: DataTablePageProps<TData, unknown>['action'];
  advancedFilters: AdvancedFiltersResultHook | undefined;
  columnSettings: ColumnSettingsResultHook | undefined;
  containerClassName: string | undefined;
  coreProps: DataTableCoreProps<TData>;
  customFilter: DataTablePageProps<TData, unknown>['customFilter'];
  dataTable: DataTableHook<TData>;
  hasMoreRows: boolean;
  isLoading: boolean;
  isLoadingMore: boolean;
  isMobile: boolean;
  labels: DataTablePageProps<TData, unknown>['labels'];
  onSearchChange: DataTablePageProps<TData, unknown>['onSearchChange'];
  onTabPrefetch: DataTablePageProps<TData, unknown>['onTabPrefetch'];
  scrollContainerRef: RefObject<HTMLDivElement | null>;
  sentinelRef: RefObject<HTMLDivElement | null>;
  selectionActions: ReactNode;
  shouldRenderPagination: boolean;
  showLoading: boolean;
  tableContentMinHeight: number | undefined;
  tabsConfig: DataTableTabsConfig<TData> | undefined;
  tabsDataTable: DataTableHook<TData>;
  hideSearch: boolean;
}

function useRetainedTableData<TData>(
  data: TData[],
  isLoading: boolean
): TData[] {
  const retainedDataRef = useRef<TData[]>(data);

  if (!isLoading) {
    retainedDataRef.current = data;

    return data;
  }

  if (retainedDataRef.current.length === 0 && data.length > 0) {
    retainedDataRef.current = data;

    return data;
  }

  if (retainedDataRef.current.length > 0) {
    return retainedDataRef.current;
  }

  return data;
}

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
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const isLoading = (props.isFetching ?? false) || (props.isLoading ?? false);
  const handledHighlightIdRef = useRef<string | null>(null);
  const highlightEnterFrameRef = useRef<number | null>(null);
  const highlightTimeoutRef = useRef<number | null>(null);
  const [activeHighlightedRowId, setActiveHighlightedRowId] = useState<
    string | undefined
  >();
  const [
    shouldSuppressHighlightedRowTransition,
    setShouldSuppressHighlightedRowTransition
  ] = useState(false);
  const [highlightVersion, setHighlightVersion] = useState(0);
  const [selectedRowsById, setSelectedRowsById] = useState<Map<string, TData>>(
    () => new Map()
  );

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
      ignoreInputs: false,
      conflictBehavior: 'replace'
    }
  );

  useHotkey(
    { key: ',', ctrl: true },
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
      ignoreInputs: true,
      conflictBehavior: 'replace'
    }
  );

  useHotkey(
    { key: 'M', ctrl: true },
    () => {
      const dialogsStore = useDialogsStore.getState();
      if (dialogsStore.hasOpenDialogs()) {
        dialogsStore.closeAll();
      }
      usePageCapabilitiesStore.getState().openDataTablePageJumpDialog();
    },
    {
      enabled: areTableShortcutsEnabled,
      preventDefault: true,
      ignoreInputs: true,
      conflictBehavior: 'replace'
    }
  );

  const mobileScroll = useMobileInfiniteScroll({
    data: props.data,
    isMobile,
    isFetching: isLoading,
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
        t('common.dataTable.criteriaEmptyDescription')
    }),
    [props.labels, t]
  );
  const action = useMemo(() => {
    if (!props.action || !props.actionPermission) {
      return props.action;
    }

    return {
      ...props.action,
      permission: props.action.permission ?? props.actionPermission
    };
  }, [props.action, props.actionPermission]);

  const showLoading = isLoading && !mobileScroll.isLoadingMore;
  const hasTabs = !!props.tabs;
  const hasControlledTabs = hasTabs && typeof props.tabFilter !== 'undefined';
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
      const columnId = getTableColumnIdOrEmpty(column);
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
    data: displayedData,
    tabs: props.tabs,
    pageSize: mobileScroll.effectivePageSize,
    initialTabFilter: props.tabFilter,
    onVisibleRowsChange: props.onVisibleRowsChange,
    customFilterFn: props.customFilterFn,
    advancedFilterData: hasExternalAdvancedFilters
      ? undefined
      : internalFilters.advancedFilterData,
    searchFields: props.searchFields,
    initialSorting: props.initialSorting,
    onSortingChange: props.onSortingChange,
    serverPagination: mobileScroll.effectiveServerPagination,
    manualTabFilter: props.manualTabFilter ?? props.serverSideTabs,
    serverSideSearch: props.serverSideSearch,
    columnSortMapping: props.columnSortMapping,
    clientSortedColumnIds: props.clientSortedColumnIds,
    columnVisibility,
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
  const clearSelection = useCallback(() => {
    setSelectedRowsById((current) =>
      current.size === 0 ? current : new Map()
    );
  }, []);

  const handleToggleSelectedRow = useCallback(
    (row: TData, selected: boolean) => {
      if (!props.selection) {
        return;
      }
      if (props.selection.isRowSelectable?.(row) === false) {
        return;
      }

      const rowId = props.selection.getRowId(row);
      setSelectedRowsById((current) => {
        const isAlreadySelected = current.has(rowId);
        if (selected && isAlreadySelected && current.get(rowId) === row) {
          return current;
        }
        if (!selected && !isAlreadySelected) {
          return current;
        }

        const next = new Map(current);
        if (selected) {
          next.set(rowId, row);
        } else {
          next.delete(rowId);
        }

        return next;
      });
    },
    [props.selection]
  );

  const visibleRows = table.getRowModel().rows;
  const visibleSelectableRows = useMemo(() => {
    if (!props.selection) {
      return [];
    }

    return visibleRows
      .map((row) => row.original)
      .filter((row) => props.selection?.isRowSelectable?.(row) ?? true);
  }, [props.selection, visibleRows]);

  const handleToggleAllVisibleRows = useCallback(
    (selected: boolean) => {
      const selection = props.selection;
      if (!selection) {
        return;
      }

      setSelectedRowsById((current) => {
        const next = new Map(current);
        let changed = false;

        for (const row of visibleSelectableRows) {
          const rowId = selection.getRowId(row);
          if (selected) {
            if (!next.has(rowId) || next.get(rowId) !== row) {
              next.set(rowId, row);
              changed = true;
            }
          } else if (next.delete(rowId)) {
            changed = true;
          }
        }

        return changed ? next : current;
      });
    },
    [props.selection, visibleSelectableRows]
  );

  const selectedRows = useMemo(
    () => Array.from(selectedRowsById.values()),
    [selectedRowsById]
  );
  const selectedRowIds = useMemo(
    () => new Set(selectedRowsById.keys()),
    [selectedRowsById]
  );
  const selectionState = useMemo<
    DataTableSelectionState<TData> | undefined
  >(() => {
    if (!props.selection) {
      return undefined;
    }

    const isAllVisibleRowsSelected =
      visibleSelectableRows.length > 0 &&
      visibleSelectableRows.every((row) =>
        selectedRowIds.has(props.selection!.getRowId(row))
      );
    const isSomeVisibleRowsSelected = visibleSelectableRows.some((row) =>
      selectedRowIds.has(props.selection!.getRowId(row))
    );

    return {
      selectedRows,
      selectedCount: selectedRows.length,
      selectedRowIds,
      isAllVisibleRowsSelected,
      isSomeVisibleRowsSelected,
      getRowId: props.selection.getRowId,
      isRowSelected: (row) =>
        selectedRowIds.has(props.selection!.getRowId(row)),
      isRowSelectable: (row) => props.selection?.isRowSelectable?.(row) ?? true,
      onToggleRow: handleToggleSelectedRow,
      onToggleAllVisibleRows: handleToggleAllVisibleRows,
      clearSelection
    };
  }, [
    clearSelection,
    handleToggleAllVisibleRows,
    handleToggleSelectedRow,
    props.selection,
    selectedRowIds,
    selectedRows,
    visibleSelectableRows
  ]);
  const selectionActions = useMemo(() => {
    if (!selectionState || selectionState.selectedCount === 0) {
      return null;
    }

    return props.selection?.renderActions?.(selectionState) ?? null;
  }, [props.selection, selectionState]);

  useEffect(() => {
    if (props.selection) {
      return;
    }

    clearSelection();
  }, [clearSelection, props.selection]);

  useEffect(() => {
    if (!props.selection || tableData.length === 0) {
      return;
    }

    setSelectedRowsById((current) => {
      if (current.size === 0) {
        return current;
      }

      const next = new Map(current);
      let changed = false;

      for (const row of tableData) {
        const rowId = props.selection!.getRowId(row);
        if (!next.has(rowId) || next.get(rowId) === row) {
          continue;
        }

        next.set(rowId, row);
        changed = true;
      }

      return changed ? next : current;
    });
  }, [props.selection, tableData]);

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

  useEffect(() => {
    setDataTablePageJumpTarget({
      currentPage,
      pageCount,
      goToPage
    });
  }, [currentPage, goToPage, pageCount, setDataTablePageJumpTarget]);

  useEffect(() => {
    return clearDataTablePageJumpTarget;
  }, [clearDataTablePageJumpTarget]);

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
  const handleTabPrefetch = useCallback(
    (value: string) =>
      props.onTabPrefetch?.(value as TTab) ?? Promise.resolve(),
    [props.onTabPrefetch]
  );

  useLayoutEffect(() => {
    if (!hasControlledTabs) {
      return;
    }
    if (showLoading && props.data.length === 0) {
      return;
    }

    const nextTab = (props.tabFilter as string | undefined) ?? 'all';
    if (nextTab === dataTable.tabFilter) {
      return;
    }

    dataTable.handleTabChange(nextTab);
  }, [
    dataTable,
    hasControlledTabs,
    props.data.length,
    props.tabFilter,
    showLoading
  ]);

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
    if (highlightEnterFrameRef.current !== null) {
      window.cancelAnimationFrame(highlightEnterFrameRef.current);
      highlightEnterFrameRef.current = null;
    }
    if (props.instantHighlightedRowEntry) {
      setShouldSuppressHighlightedRowTransition(true);
      highlightEnterFrameRef.current = window.requestAnimationFrame(() => {
        setShouldSuppressHighlightedRowTransition(false);
        highlightEnterFrameRef.current = null;
      });
    } else {
      setShouldSuppressHighlightedRowTransition(false);
    }
    setHighlightVersion((previous) => previous + 1);
    props.onHighlightHandled?.();
  }, [
    currentPage,
    goToPage,
    isMobile,
    pageSize,
    props.getRowId,
    props.highlightedRowId,
    props.instantHighlightedRowEntry,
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
      if (highlightEnterFrameRef.current !== null) {
        window.cancelAnimationFrame(highlightEnterFrameRef.current);
        highlightEnterFrameRef.current = null;
      }
      if (highlightTimeoutRef.current !== null) {
        window.clearTimeout(highlightTimeoutRef.current);
        highlightTimeoutRef.current = null;
      }
    };
  }, [activeHighlightedRowId, highlightVersion]);

  const shouldRenderPagination = !isMobile;
  const tabsDataTable: DataTableHook<TData> = {
    ...dataTable,
    tabFilter: hasControlledTabs
      ? ((props.tabFilter as string | undefined) ?? 'all')
      : dataTable.tabFilter,
    handleTabChange
  };
  const activeTabFilter =
    (props.tabFilter as string | undefined) ?? dataTable.tabFilter;
  const hasServerSideCriteria =
    (props.serverSideSearch && dataTable.searchQuery.trim().length > 0) ||
    ((props.manualTabFilter || props.serverSideTabs) &&
      activeTabFilter !== 'all') ||
    (hasExternalAdvancedFilters && (advancedFilters?.isActive ?? false));
  const isSourceEmpty =
    props.isSourceEmpty ??
    (hasServerSideCriteria ? false : displayedData.length === 0);
  const coreDataTable = useMemo(
    () => ({
      table: dataTable.table,
      tableRenderState: dataTable.tableRenderState
    }),
    [dataTable.table, dataTable.tableRenderState]
  );
  const coreProps = useMemo<DataTableCoreProps<TData>>(
    () => ({
      dataTable: coreDataTable,
      labels,
      isSourceEmpty,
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
      coreDataTable,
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
    isLoading,
    isLoadingMore: mobileScroll.isLoadingMore,
    isMobile,
    labels,
    onSearchChange: props.onSearchChange,
    onTabPrefetch: props.onTabPrefetch ? handleTabPrefetch : undefined,
    scrollContainerRef,
    sentinelRef: mobileScroll.sentinelRef,
    selectionActions,
    shouldRenderPagination,
    showLoading,
    tableContentMinHeight,
    tabsConfig: props.tabs,
    tabsDataTable
  };
}
