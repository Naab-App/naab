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
  hasNextPage?: boolean;
  /** Changes when filters/tabs/search change — resets mobile infinite-scroll accumulation */
  listScopeKey?: string;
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

function applyTableUpdater<T>(previous: T, updater: T | ((old: T) => T)): T {
  return typeof updater === 'function'
    ? (updater as (old: T) => T)(previous)
    : updater;
}

function resolveClientFilteredData<TData>(options: {
  data: TData[];
  tabs?: DataTableTabsConfig<TData>;
  tabFilter: string;
  skipClientTabFilter: boolean;
  customFilterFn?: (item: TData, filterValue: string) => boolean;
  advancedFilterData?: (data: TData[]) => TData[];
  searchFields?: (keyof TData)[];
  searchQuery: string;
  skipClientSearch: boolean;
}): TData[] {
  let result = options.data;
  const q = normalizeSearchText(options.searchQuery);

  if (!options.skipClientTabFilter && options.tabFilter !== 'all') {
    if (options.customFilterFn) {
      const filter = options.customFilterFn;
      result = result.filter((row) => filter(row, options.tabFilter));
    } else if (options.tabs) {
      const { field } = options.tabs;
      result = result.filter((row) =>
        doesDataTableTabFieldMatchFilter(row[field], options.tabFilter)
      );
    }
  }

  if (options.advancedFilterData) {
    result = options.advancedFilterData(result);
  }

  if (
    !options.skipClientSearch &&
    q.length > 0 &&
    options.searchFields?.length
  ) {
    const fields = options.searchFields;
    result = result.filter((row) =>
      fields.some((field) => {
        const value = row[field];

        return value != null && searchTextIncludes(String(value), q);
      })
    );
  }

  return result;
}

function useShallowStableArray<TData>(data: TData[]): TData[] {
  const ref = useRef(data);
  if (!areArraysEqual(ref.current, data)) ref.current = data;

  return ref.current;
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
  const [tabFilter, setTabFilter] = useState(initialTabFilter);
  const [searchQuery, setSearchQuery] = useState('');
  const [stableServerTotal, setStableServerTotal] = useState(
    serverPagination?.total ?? 0
  );

  const serverTotal = isServerPaginated ? stableServerTotal : 0;
  const serverHasNextPage = serverPagination?.hasNextPage;
  const hasCompleteServerData =
    isServerPaginated &&
    serverHasNextPage === false &&
    serverTotal <= data.length;

  useEffect(() => {
    if (!serverPagination) return;
    const pageIndex = serverPagination.page - 1;
    const pageSize = serverPagination.pageSize;
    setPagination((prev) =>
      prev.pageIndex === pageIndex && prev.pageSize === pageSize
        ? prev
        : { pageIndex, pageSize }
    );
  }, [serverPagination?.page, serverPagination?.pageSize, serverPagination]);

  useEffect(() => {
    if (typeof serverPagination?.total === 'number') {
      setStableServerTotal(serverPagination.total);
    }
  }, [serverPagination?.total]);

  const filteredData = useShallowStableArray(
    useMemo(
      () =>
        isServerPaginated
          ? data
          : resolveClientFilteredData({
              data,
              tabs,
              tabFilter,
              skipClientTabFilter,
              customFilterFn,
              advancedFilterData,
              searchFields,
              searchQuery,
              skipClientSearch
            }),
      [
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
      ]
    )
  );

  const handleSortingChange = useCallback(
    (updater: SortingState | ((old: SortingState) => SortingState)) => {
      setSorting((prev) => {
        const next = applyTableUpdater(prev, updater);
        onSortingChangeProp?.(next);

        return next;
      });
    },
    [onSortingChangeProp]
  );

  const handlePaginationChange = useCallback(
    (
      updater: PaginationState | ((old: PaginationState) => PaginationState)
    ) => {
      setPagination((prev) => {
        const next = applyTableUpdater(prev, updater);

        return prev.pageIndex === next.pageIndex &&
          prev.pageSize === next.pageSize
          ? prev
          : next;
      });
    },
    []
  );

  const resetClientPageIndex = useCallback(() => {
    if (isServerPaginated) return;
    setPagination((prev) =>
      prev.pageIndex === 0 ? prev : { ...prev, pageIndex: 0 }
    );
  }, [isServerPaginated]);

  const serverPageCount = isServerPaginated
    ? serverHasNextPage !== undefined
      ? Math.max(
          pagination.pageIndex + 1 + (serverHasNextPage ? 1 : 0),
          1
        )
      : Math.ceil(serverTotal / pagination.pageSize)
    : undefined;
  const shouldSortManually =
    (isServerPaginated || isTableSortMapped) && !hasCompleteServerData;

  const table = useReactTable({
    data: filteredData,
    columns: effectiveColumns,
    state: { sorting, columnFilters, pagination, columnOrder },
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
    ? Math.max(1, serverPageCount ?? 1)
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
      resetClientPageIndex();
    },
    [resetClientPageIndex]
  );

  const handleTabChange = useCallback(
    (value: string) => {
      setTabFilter(value);
      resetClientPageIndex();
    },
    [resetClientPageIndex]
  );

  const goToNextPage = useCallback(() => {
    if (isServerPaginated && serverPagination) {
      const nextPage =
        serverHasNextPage !== undefined
          ? currentPage + 1
          : Math.min(currentPage + 1, pageCount);
      serverPagination.onPageChange(nextPage);
    } else {
      table.nextPage();
    }
  }, [
    isServerPaginated,
    serverPagination,
    serverHasNextPage,
    currentPage,
    pageCount,
    table
  ]);

  const goToPreviousPage = useCallback(() => {
    if (isServerPaginated && serverPagination) {
      serverPagination.onPageChange(Math.max(currentPage - 1, 1));
    } else {
      table.previousPage();
    }
  }, [isServerPaginated, serverPagination, currentPage, table]);

  const goToPage = useCallback(
    (page: number) => {
      if (isServerPaginated && serverPagination) {
        serverPagination.onPageChange(Math.max(1, Math.min(page, pageCount)));
      } else {
        setPagination((prev) => ({
          ...prev,
          pageIndex: Math.max(0, Math.min(page - 1, pageCount - 1))
        }));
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
    ? serverHasNextPage !== undefined
      ? serverHasNextPage
      : currentPage < pageCount
    : table.getCanNextPage();
  const canGoPrevious = isServerPaginated
    ? currentPage > 1
    : table.getCanPreviousPage();

  useEffect(() => {
    if (isServerPaginated || autoResetPageIndex) return;
    setPagination((prev) => {
      const maxPageIndex = Math.max(
        0,
        Math.ceil(filteredData.length / prev.pageSize) - 1
      );

      return prev.pageIndex > maxPageIndex
        ? { ...prev, pageIndex: maxPageIndex }
        : prev;
    });
  }, [autoResetPageIndex, filteredData.length, isServerPaginated]);

  useEffect(() => {
    onVisibleRowsChange?.(table.getRowModel().rows.map((row) => row.original));
  }, [onVisibleRowsChange, table]);

  const sortParams: TableSortParams = useMemo(() => {
    if (!columnSortMapping) return {};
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
