import {
  type ReactNode,
  type RefObject,
  useEffect,
  useMemo,
  useRef
} from 'react';
import type { DataTableCoreProps } from '@/@types/common/components/data-table/data-table-core';
import type { DataTablePageProps } from '@/@types/common/components/data-table/data-table-page';
import type {
  DataTableTabsConfig
} from '@/@types/common/data-table';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import type { AdvancedFiltersResultHook } from '@/hooks/common/advanced-filters';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import type { ColumnSettingsResultHook } from '@/hooks/common/column-settings';
import { useColumnSettings } from '@/hooks/common/column-settings';
import { type DataTableHook, useDataTable } from '@/hooks/common/data-table';
import { useDataTablePageCapabilities } from '@/hooks/common/data-table-page-capabilities';
import { useDataTablePageHotkeys } from '@/hooks/common/data-table-page-hotkeys';
import { useDataTablePageRowHighlight } from '@/hooks/common/data-table-page-row-highlight';
import { useDataTablePageSelection } from '@/hooks/common/data-table-page-selection';
import { useDataTablePageTabs } from '@/hooks/common/data-table-page-tabs';
import { useMobileInfiniteScroll } from '@/hooks/common/mobile-infinite-scroll';
import { useTableAdvancedFilters } from '@/hooks/common/table-advanced-filters';
import { getTableColumnIdOrEmpty } from '@/utils/common/table-column-id';

const DEFAULT_TABLE_ROW_HEIGHT = 45;
const TABLE_HEADER_HEIGHT = 50;

export interface DataTablePageResult<TData> {
  action: DataTablePageProps<TData, unknown>['action'];
  advancedFilters: AdvancedFiltersResultHook | undefined;
  columnSettings: ColumnSettingsResultHook | undefined;
  containerClassName: string | undefined;
  embedded: boolean;
  coreProps: DataTableCoreProps<TData>;
  customFilter: DataTablePageProps<TData, unknown>['customFilter'];
  dataTable: DataTableHook<TData>;
  hasMoreRows: boolean;
  hideSearch: boolean;
  isError: boolean;
  isLoading: boolean;
  isLoadingMore: boolean;
  isMobile: boolean;
  labels: DataTablePageProps<TData, unknown>['labels'];
  onSearchChange: DataTablePageProps<TData, unknown>['onSearchChange'];
  onRetry: DataTablePageProps<TData, unknown>['onRetry'];
  scrollContainerRef: RefObject<HTMLDivElement | null>;
  sentinelRef: RefObject<HTMLDivElement | null>;
  selectionActions: ReactNode;
  shouldRenderPagination: boolean;
  showLoading: boolean;
  tableContentMinHeight: number | undefined;
  tabsConfig: DataTableTabsConfig<TData> | undefined;
  tabsDataTable: DataTableHook<TData>;
}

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

function resolveDataTablePageEmptyState(options: {
  advancedFiltersActive: boolean;
  displayedDataLength: number;
  hasExternalAdvancedFilters: boolean;
  isError: boolean;
  isServerSideSearch: boolean;
  isSourceEmptyOverride: boolean | undefined;
  manualTabFilter: boolean;
  searchQuery: string;
  serverSideTabs: boolean;
  showLoading: boolean;
  tabFilter: string;
  tableDataLength: number;
}) {
  const hasServerSideCriteria =
    (options.isServerSideSearch &&
      options.searchQuery.trim().length > 0) ||
    ((options.manualTabFilter || options.serverSideTabs) &&
      options.tabFilter !== 'all') ||
    (options.hasExternalAdvancedFilters && options.advancedFiltersActive);
  const isSourceEmpty =
    options.isSourceEmptyOverride ??
    (hasServerSideCriteria ? false : options.displayedDataLength === 0);
  const hasTableLoadError =
    options.isError &&
    options.tableDataLength === 0 &&
    !options.showLoading;
  const emptyStateKind = hasTableLoadError
    ? ('error' as const)
    : isSourceEmpty
      ? ('source-empty' as const)
      : ('criteria-empty' as const);

  return { emptyStateKind, hasTableLoadError, isSourceEmpty };
}

export function useDataTablePage<
  TData,
  TValue = unknown,
  TTab extends string = string
>(props: DataTablePageProps<TData, TValue, TTab>): DataTablePageResult<TData> {
  const { isMobile } = useBreakpoint();
  const isEmbedded = props.embedded ?? false;
  const isMobileTableLayout = isMobile && !isEmbedded;
  const { t } = useTranslation();
  const defaultPageSize = props.pageSize ?? 10;
  const isServerSideSearch =
    props.serverSideSearch ?? Boolean(props.onSearchChange);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const wasMobileRef = useRef(isMobileTableLayout);
  const hasTableRows = props.data.length > 0;
  const isLoading =
    !hasTableRows &&
    ((props.isFetching ?? false) || (props.isLoading ?? false));

  useDataTablePageHotkeys();

  const mobileScroll = useMobileInfiniteScroll({
    data: props.data,
    isMobile: isMobileTableLayout,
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
    if (!props.action || !props.actionPermission) {
      return props.action;
    }

    return {
      ...props.action,
      permission: props.action.permission ?? props.actionPermission
    };
  }, [props.action, props.actionPermission]);

  const showLoading = isLoading && !mobileScroll.isLoadingMore;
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
    !isMobileTableLayout && minVisibleDataRows > 0
      ? TABLE_HEADER_HEIGHT + minVisibleDataRows * effectiveRowHeight
      : undefined;
  const columnSettings = useColumnSettings({
    tableId: props.tableId ?? 'default',
    columns: props.columns as ColumnDef<TData, unknown>[]
  });
  const columnOrder = useMemo<string[] | undefined>(() => {
    if (!props.tableId || columnSettings.isLoading) {
      return undefined;
    }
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

  useDataTablePageCapabilities(currentPage, pageCount, goToPage);

  const { activeTabFilter, tabsDataTable } = useDataTablePageTabs({
    dataLength: props.data.length,
    dataTable,
    onTabFilterChange: props.onTabFilterChange,
    showLoading,
    tabFilter: props.tabFilter,
    tabs: props.tabs
  });
  const { selectionActions, selectionState } = useDataTablePageSelection({
    selection: props.selection,
    tableData,
    visibleRows: table.getRowModel().rows
  });
  const {
    activeHighlightedRowId,
    highlightVersion,
    shouldSuppressHighlightedRowTransition
  } = useDataTablePageRowHighlight({
    currentPage,
    getRowId: props.getRowId,
    goToPage,
    highlightedRowId: props.highlightedRowId,
    instantHighlightedRowEntry: props.instantHighlightedRowEntry,
    isMobileTableLayout,
    onHighlightHandled: props.onHighlightHandled,
    pageSize,
    table
  });

  useEffect(() => {
    if (!props.searchResetToken) {
      return;
    }
    setSearchQuery('');
    props.onSearchChange?.('');
  }, [props.onSearchChange, props.searchResetToken, setSearchQuery]);
  useEffect(() => {
    if (props.serverPagination) {
      wasMobileRef.current = isMobileTableLayout;

      return;
    }
    const wasMobile = wasMobileRef.current;
    wasMobileRef.current = isMobileTableLayout;
    if (isMobileTableLayout) {
      if (dataTable.pageSize !== mobileScroll.effectivePageSize) {
        setDataTablePageSize(mobileScroll.effectivePageSize);
      }

      return;
    }
    if (wasMobile && !isMobileTableLayout) {
      setDataTablePageSize(defaultPageSize);
    }
  }, [
    isMobileTableLayout,
    setDataTablePageSize,
    props.serverPagination,
    defaultPageSize,
    dataTable.pageSize,
    mobileScroll.effectivePageSize
  ]);

  const { emptyStateKind, hasTableLoadError, isSourceEmpty } =
    resolveDataTablePageEmptyState({
      advancedFiltersActive: advancedFilters?.isActive ?? false,
      displayedDataLength: displayedData.length,
      hasExternalAdvancedFilters,
      isError: props.isError ?? false,
      isServerSideSearch,
      isSourceEmptyOverride: props.isSourceEmpty,
      manualTabFilter: props.manualTabFilter ?? false,
      searchQuery: dataTable.searchQuery,
      serverSideTabs: props.serverSideTabs ?? false,
      showLoading,
      tabFilter: activeTabFilter,
      tableDataLength: tableData.length
    });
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
      containerClassName: 'h-auto overflow-visible'
    }),
    [
      activeHighlightedRowId,
      columnSettings.reorderColumns,
      dataTable.table,
      dataTable.tableRenderState,
      emptyStateKind,
      hasTableLoadError,
      highlightVersion,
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
    embedded: isEmbedded,
    coreProps,
    customFilter: props.customFilter,
    hideSearch: props.hideSearch ?? false,
    dataTable,
    hasMoreRows: mobileScroll.hasMore,
    isError: props.isError ?? false,
    isLoading,
    isLoadingMore: mobileScroll.isLoadingMore,
    isMobile: isMobileTableLayout,
    labels,
    onSearchChange: props.onSearchChange,
    onRetry: props.onRetry,
    scrollContainerRef,
    sentinelRef: mobileScroll.sentinelRef,
    selectionActions,
    shouldRenderPagination: !isMobileTableLayout,
    showLoading,
    tableContentMinHeight,
    tabsConfig: props.tabs,
    tabsDataTable
  };
}
