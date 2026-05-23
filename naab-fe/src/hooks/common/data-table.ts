import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { DataTableTabsConfig } from '@/@types/common/data-table';
import {
  normalizeSearchText,
  searchTextIncludes
} from '@naab/shared/search-text';
import type {
  ColumnDef,
  PaginationState,
  SortingState
} from '@tanstack/react-table';
import {
  getCoreRowModel,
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
  customFilterFn?: (item: TData, filterValue: string) => boolean;
  searchFields?: (keyof TData)[];
  initialSorting?: SortingState;
  sortDescFirst?: boolean;
  onSortingChange?: (sorting: SortingState) => void;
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
  const defaultPageSize = props.pageSize ?? 10;
  const initialTabFilter = props.initialTabFilter ?? 'all';
  const initialSorting = props.initialSorting ?? [];
  const sortDescFirst = props.sortDescFirst ?? true;
  const manualTabFilter = props.manualTabFilter ?? false;
  const serverSideSearch = props.serverSideSearch ?? false;
  const isServerPaginated = !!props.serverPagination;
  const skipClientTabFilter = isServerPaginated || manualTabFilter;
  const skipClientSearch = isServerPaginated || serverSideSearch;

  const effectiveColumns = useMemo(
    () =>
      applyColumnSortMapping(
        props.columns,
        props.columnSortMapping,
        props.clientSortedColumnIds ?? []
      ),
    [props.columns, props.columnSortMapping, props.clientSortedColumnIds]
  );

  const [sorting, setSorting] = useState<SortingState>(initialSorting);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: props.serverPagination ? props.serverPagination.page - 1 : 0,
    pageSize: props.serverPagination?.pageSize ?? defaultPageSize
  });
  const [tabFilter, setTabFilter] = useState(initialTabFilter);
  const [searchQuery, setSearchQuery] = useState('');
  const [stableServerTotal, setStableServerTotal] = useState(
    props.serverPagination?.total ?? 0
  );

  const serverTotal = isServerPaginated ? stableServerTotal : 0;
  const serverHasNextPage = props.serverPagination?.hasNextPage;
  const hasCompleteServerData =
    isServerPaginated &&
    serverHasNextPage === false &&
    serverTotal <= props.data.length;

  useEffect(() => {
    if (!props.serverPagination) return;
    const pageIndex = props.serverPagination.page - 1;
    const pageSize = props.serverPagination.pageSize;
    setPagination((prev) =>
      prev.pageIndex === pageIndex && prev.pageSize === pageSize
        ? prev
        : { pageIndex, pageSize }
    );
  }, [props.serverPagination]);

  useEffect(() => {
    if (typeof props.serverPagination?.total === 'number') {
      setStableServerTotal(props.serverPagination.total);
    }
  }, [props.serverPagination?.total]);

  const filteredData = useShallowStableArray(
    useMemo(
      () =>
        isServerPaginated
          ? props.data
          : resolveClientFilteredData({
              data: props.data,
              tabs: props.tabs,
              tabFilter,
              skipClientTabFilter,
              customFilterFn: props.customFilterFn,
              advancedFilterData: props.advancedFilterData,
              searchFields: props.searchFields,
              searchQuery,
              skipClientSearch
            }),
      [
        props.data,
        props.tabs,
        tabFilter,
        props.customFilterFn,
        props.advancedFilterData,
        searchQuery,
        props.searchFields,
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
        props.onSortingChange?.(next);

        return next;
      });
    },
    [props.onSortingChange]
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
      ? Math.max(pagination.pageIndex + 1 + (serverHasNextPage ? 1 : 0), 1)
      : Math.ceil(serverTotal / pagination.pageSize)
    : undefined;
  const shouldSortManually =
    (!!props.columnSortMapping || isServerPaginated) && !hasCompleteServerData;

  const table = useReactTable({
    data: filteredData,
    columns: effectiveColumns,
    state: { sorting, pagination, columnOrder: props.columnOrder },
    onSortingChange: handleSortingChange,
    onPaginationChange: handlePaginationChange,
    autoResetPageIndex: !isServerPaginated,
    sortDescFirst,
    manualPagination: isServerPaginated,
    manualSorting: shouldSortManually,
    pageCount: serverPageCount,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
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
    if (isServerPaginated && props.serverPagination) {
      const nextPage =
        serverHasNextPage !== undefined
          ? currentPage + 1
          : Math.min(currentPage + 1, pageCount);
      props.serverPagination.onPageChange(nextPage);
    } else {
      table.nextPage();
    }
  }, [
    isServerPaginated,
    props.serverPagination,
    serverHasNextPage,
    currentPage,
    pageCount,
    table
  ]);

  const goToPreviousPage = useCallback(() => {
    if (isServerPaginated && props.serverPagination) {
      props.serverPagination.onPageChange(Math.max(currentPage - 1, 1));
    } else {
      table.previousPage();
    }
  }, [isServerPaginated, props.serverPagination, currentPage, table]);

  const goToPage = useCallback(
    (page: number) => {
      if (isServerPaginated && props.serverPagination) {
        props.serverPagination.onPageChange(Math.max(1, Math.min(page, pageCount)));
      } else {
        setPagination((prev) => ({
          ...prev,
          pageIndex: Math.max(0, Math.min(page - 1, pageCount - 1))
        }));
      }
    },
    [isServerPaginated, props.serverPagination, pageCount]
  );

  const setPageSize = useCallback(
    (size: number) => {
      if (isServerPaginated && props.serverPagination?.onPageSizeChange) {
        props.serverPagination.onPageSizeChange(size);
      } else {
        setPagination({ pageIndex: 0, pageSize: size });
      }
    },
    [isServerPaginated, props.serverPagination]
  );

  const canGoNext = isServerPaginated
    ? serverHasNextPage !== undefined
      ? serverHasNextPage
      : currentPage < pageCount
    : table.getCanNextPage();
  const canGoPrevious = isServerPaginated
    ? currentPage > 1
    : table.getCanPreviousPage();

  const sortParams: TableSortParams = useMemo(() => {
    if (!props.columnSortMapping) return {};
    const [active] = sorting;
    if (
      active &&
      (props.clientSortedColumnIds?.includes(active.id) ||
        hasCompleteServerData)
    ) {
      return {};
    }

    return getTableSortParams(sorting, props.columnSortMapping);
  }, [
    sorting,
    props.columnSortMapping,
    props.clientSortedColumnIds,
    hasCompleteServerData
  ]);

  const tableRenderState = useMemo(
    () => ({}),
    [
      filteredData,
      effectiveColumns,
      sorting,
      pagination,
      props.columnOrder,
      serverPageCount,
      hasCompleteServerData,
      sortDescFirst,
      isServerPaginated,
      shouldSortManually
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
