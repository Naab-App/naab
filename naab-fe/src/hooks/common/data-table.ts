import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { DataTableTabsConfig } from '@/@types/common/data-table';
import {
  normalizeSearchText,
  searchTextIncludes
} from '@naab/shared/search-text';
import type {
  ColumnDef,
  ColumnFiltersState,
  PaginationState,
  SortingState
} from '@tanstack/react-table';
import {
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable
} from '@tanstack/react-table';
import type {
  ColumnSortMapping,
  TableSortParams
} from '@/hooks/common/sorting';
import {
  applyColumnSortMapping,
  getTableSortParams
} from '@/hooks/common/sorting';
import { areArraysEqual } from '@/utils/common/arrays';
import { doesDataTableTabFieldMatchFilter } from '@/utils/common/data-table-tab-filter';

export interface ServerPaginationConfig {
  page: number;
  pageSize: number;
  total?: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
}

interface DataTablePropsHook<TData, TValue> {
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
  tabs?: DataTableTabsConfig<TData>;
  pageSize?: number;
  initialTabFilter?: string;
  onVisibleRowsChange?: (rows: TData[]) => void;
  autoResetPageIndex?: boolean;
  customFilterFn?: (item: TData, filterValue: string) => boolean;

  searchFields?: (keyof TData)[];

  initialSorting?: SortingState;
  sortDescFirst?: boolean;

  onSortingChange?: (sorting: SortingState) => void;

  manualSorting?: boolean;

  serverPagination?: ServerPaginationConfig;

  manualTabFilter?: boolean;

  serverSideSearch?: boolean;

  columnSortMapping?: ColumnSortMapping;
  advancedFilterData?: (data: TData[]) => TData[];
  clientSortedColumnIds?: string[];
  columnOrder?: string[];
}

export type DataTableHook<TData> = ReturnType<typeof useDataTable<TData>>;

export function resolvePaginationStateUpdate(
  previous: PaginationState,
  updater: PaginationState | ((old: PaginationState) => PaginationState)
): PaginationState {
  const next = typeof updater === 'function' ? updater(previous) : updater;

  if (
    previous.pageIndex === next.pageIndex &&
    previous.pageSize === next.pageSize
  ) {
    return previous;
  }

  return next;
}

interface ClientFilteredDataOptions<TData> {
  data: TData[];
  tabs?: DataTableTabsConfig<TData>;
  tabFilter: string;
  skipClientTabFilter: boolean;
  customFilterFn?: (item: TData, filterValue: string) => boolean;
  advancedFilterData?: (data: TData[]) => TData[];
  searchFields?: (keyof TData)[];
  searchQuery: string;
  skipClientSearch: boolean;
}

export function resolveClientFilteredData<TData>(
  options: ClientFilteredDataOptions<TData>
): TData[] {
  let result = options.data;
  const normalizedSearchQuery = normalizeSearchText(options.searchQuery);

  if (!options.skipClientTabFilter && options.tabFilter !== 'all') {
    if (options.customFilterFn) {
      const customFilterFn = options.customFilterFn;
      result = result.filter((row) => customFilterFn(row, options.tabFilter));
    } else if (options.tabs) {
      const tabs = options.tabs;
      result = result.filter((row) =>
        doesDataTableTabFieldMatchFilter(row[tabs.field], options.tabFilter)
      );
    }
  }

  if (options.advancedFilterData) {
    result = options.advancedFilterData(result);
  }

  if (
    !options.skipClientSearch &&
    normalizedSearchQuery.length > 0 &&
    options.searchFields &&
    options.searchFields.length > 0
  ) {
    const searchFields = options.searchFields;
    result = result.filter((row) =>
      searchFields.some((field) => {
        const value = row[field];
        if (value == null) return false;

        return searchTextIncludes(String(value), normalizedSearchQuery);
      })
    );
  }

  return result;
}

function useShallowStableArray<TData>(data: TData[]): TData[] {
  const stableDataRef = useRef(data);

  if (!areArraysEqual(stableDataRef.current, data)) {
    stableDataRef.current = data;
  }

  return stableDataRef.current;
}

export function useDataTable<TData, TValue = unknown>(
  props: DataTablePropsHook<TData, TValue>
) {
  const {
    columns,
    data,
    tabs,
    pageSize: defaultPageSize = 10,
    initialTabFilter = 'all',
    onVisibleRowsChange,
    autoResetPageIndex = true,
    customFilterFn,
    searchFields,
    initialSorting = [],
    sortDescFirst = true,
    onSortingChange: onSortingChangeProp,
    serverPagination,
    manualTabFilter = false,
    serverSideSearch = false,
    columnSortMapping,
    advancedFilterData,
    clientSortedColumnIds,
    columnOrder
  } = props;

  const isServerPaginated = !!serverPagination;
  const isTableSortMapped = !!columnSortMapping;
  const skipClientTabFilter = isServerPaginated || manualTabFilter;
  const skipClientSearch = isServerPaginated || serverSideSearch;

  const effectiveColumns = useMemo(
    () =>
      applyColumnSortMapping(
        columns,
        columnSortMapping,
        clientSortedColumnIds ?? []
      ),
    [columns, columnSortMapping, clientSortedColumnIds]
  );

  const [sorting, setSorting] = useState<SortingState>(initialSorting);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: serverPagination ? serverPagination.page - 1 : 0,
    pageSize: serverPagination?.pageSize ?? defaultPageSize
  });
  const [tabFilter, setTabFilter] = useState<string>(initialTabFilter);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [stableServerTotal, setStableServerTotal] = useState<number>(
    serverPagination?.total ?? 0
  );
  const serverTotal = isServerPaginated ? stableServerTotal : 0;
  const hasCompleteServerData = isServerPaginated && serverTotal <= data.length;

  useEffect(() => {
    if (!serverPagination) {
      return;
    }
    const newPageIndex = serverPagination.page - 1;
    const newPageSize = serverPagination.pageSize;
    setPagination((prev) => {
      if (prev.pageIndex === newPageIndex && prev.pageSize === newPageSize) {
        return prev;
      }

      return { pageIndex: newPageIndex, pageSize: newPageSize };
    });
  }, [serverPagination?.page, serverPagination?.pageSize, serverPagination]);

  useEffect(() => {
    if (typeof serverPagination?.total === 'number') {
      setStableServerTotal(serverPagination.total);
    }
  }, [serverPagination?.total]);

  const nextFilteredData = useMemo(() => {
    if (isServerPaginated) {
      return data;
    }

    return resolveClientFilteredData({
      data,
      tabs,
      tabFilter,
      skipClientTabFilter,
      customFilterFn,
      advancedFilterData,
      searchFields,
      searchQuery,
      skipClientSearch
    });
  }, [
    data,
    tabs,
    tabFilter,
    customFilterFn,
    advancedFilterData,
    searchQuery,
    searchFields,
    isServerPaginated,
    skipClientTabFilter,
    skipClientSearch
  ]);
  const filteredData = useShallowStableArray(nextFilteredData);

  const handleSortingChange = useCallback(
    (updater: SortingState | ((old: SortingState) => SortingState)) => {
      setSorting((prev) => {
        const newSorting =
          typeof updater === 'function' ? updater(prev) : updater;
        onSortingChangeProp?.(newSorting);

        return newSorting;
      });
    },
    [onSortingChangeProp]
  );
  const handlePaginationChange = useCallback(
    (
      updater: PaginationState | ((old: PaginationState) => PaginationState)
    ) => {
      setPagination((prev) => {
        return resolvePaginationStateUpdate(prev, updater);
      });
    },
    []
  );

  const serverPageCount = isServerPaginated
    ? Math.ceil(serverTotal / pagination.pageSize)
    : undefined;
  const shouldSortManually =
    (isServerPaginated || isTableSortMapped) && !hasCompleteServerData;

  const table = useReactTable({
    data: filteredData,
    columns: effectiveColumns,
    state: {
      sorting,
      columnFilters,
      pagination,
      columnOrder
    },
    onSortingChange: handleSortingChange,
    onColumnFiltersChange: setColumnFilters,
    onPaginationChange: handlePaginationChange,
    autoResetPageIndex: isServerPaginated ? false : autoResetPageIndex,
    sortDescFirst,
    manualPagination: isServerPaginated,
    manualSorting: shouldSortManually,
    pageCount: serverPageCount,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    ...(isServerPaginated
      ? {}
      : { getPaginationRowModel: getPaginationRowModel() })
  });

  const totalRows = isServerPaginated ? serverTotal : filteredData.length;
  const pageCount = isServerPaginated
    ? Math.max(1, Math.ceil(serverTotal / pagination.pageSize))
    : table.getPageCount();
  const currentPage = pagination.pageIndex + 1;
  const startEntry =
    totalRows > 0 ? pagination.pageIndex * pagination.pageSize + 1 : 0;
  const endEntry = Math.min(
    (pagination.pageIndex + 1) * pagination.pageSize,
    totalRows
  );

  const setSearchQuery_ = useCallback(
    (value: string) => {
      setSearchQuery(value);
      if (!isServerPaginated) {
        setPagination((prev) =>
          prev.pageIndex === 0 ? prev : { ...prev, pageIndex: 0 }
        );
      }
    },
    [isServerPaginated]
  );

  const handleTabChange = useCallback(
    (value: string) => {
      setTabFilter(value);
      if (!isServerPaginated) {
        setPagination((prev) =>
          prev.pageIndex === 0 ? prev : { ...prev, pageIndex: 0 }
        );
      }
    },
    [isServerPaginated]
  );

  const goToNextPage = useCallback(() => {
    if (isServerPaginated && serverPagination) {
      const nextPage = Math.min(currentPage + 1, pageCount);
      serverPagination.onPageChange(nextPage);
    } else {
      table.nextPage();
    }
  }, [isServerPaginated, serverPagination, currentPage, pageCount, table]);

  const goToPreviousPage = useCallback(() => {
    if (isServerPaginated && serverPagination) {
      const prevPage = Math.max(currentPage - 1, 1);
      serverPagination.onPageChange(prevPage);
    } else {
      table.previousPage();
    }
  }, [isServerPaginated, serverPagination, currentPage, table]);

  const goToPage = useCallback(
    (page: number) => {
      if (isServerPaginated && serverPagination) {
        const clampedPage = Math.max(1, Math.min(page, pageCount));
        serverPagination.onPageChange(clampedPage);
      } else {
        const pageIndex = Math.max(0, Math.min(page - 1, pageCount - 1));
        setPagination((prev) => ({ ...prev, pageIndex }));
      }
    },
    [isServerPaginated, serverPagination, pageCount]
  );

  const setPageSize = useCallback(
    (size: number) => {
      if (isServerPaginated && serverPagination?.onPageSizeChange) {
        serverPagination.onPageSizeChange(size);
      } else {
        setPagination({ pageIndex: 0, pageSize: size });
      }
    },
    [isServerPaginated, serverPagination]
  );

  const canGoNext = isServerPaginated
    ? currentPage < pageCount
    : table.getCanNextPage();
  const canGoPrevious = isServerPaginated
    ? currentPage > 1
    : table.getCanPreviousPage();

  useEffect(() => {
    if (isServerPaginated || autoResetPageIndex) {
      return;
    }

    setPagination((prev) => {
      const maxPageIndex = Math.max(
        0,
        Math.ceil(filteredData.length / prev.pageSize) - 1
      );

      if (prev.pageIndex > maxPageIndex) {
        return { ...prev, pageIndex: maxPageIndex };
      }

      return prev;
    });
  }, [autoResetPageIndex, filteredData.length, isServerPaginated]);

  useEffect(() => {
    if (!onVisibleRowsChange) {
      return;
    }
    const visibleRows = table.getRowModel().rows.map((row) => row.original);
    onVisibleRowsChange(visibleRows);
  }, [onVisibleRowsChange, table]);

  const sortParams: TableSortParams = useMemo(() => {
    if (!columnSortMapping) {
      return {};
    }
    const [active] = sorting;
    if (
      active &&
      (clientSortedColumnIds?.includes(active.id) || hasCompleteServerData)
    ) {
      return {};
    }

    return getTableSortParams(sorting, columnSortMapping);
  }, [
    sorting,
    columnSortMapping,
    clientSortedColumnIds,
    hasCompleteServerData
  ]);
  const tableRenderState = useMemo(
    () => ({}),
    [
      filteredData,
      effectiveColumns,
      sorting,
      columnFilters,
      pagination,
      columnOrder,
      serverPageCount,
      isServerPaginated,
      isTableSortMapped,
      hasCompleteServerData,
      shouldSortManually,
      sortDescFirst
    ]
  );

  return {
    table,
    tableRenderState,
    tabFilter,
    handleTabChange,
    searchQuery,
    setSearchQuery: setSearchQuery_,
    totalRows,
    pageCount,
    currentPage,
    pageSize: pagination.pageSize,
    startEntry,
    endEntry,
    goToNextPage,
    goToPreviousPage,
    goToPage,
    setPageSize,
    canGoNext,
    canGoPrevious,
    sorting,
    sortParams,
    isServerPaginated
  };
}
