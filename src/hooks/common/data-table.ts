import { useCallback, useEffect, useMemo, useState } from 'react';

import type { DataTableTabsConfig } from '@/@types/common/data-table';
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

interface UseDataTableOptions<TData, TValue> {
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
  tabs?: DataTableTabsConfig<TData>;
  pageSize?: number;
  initialTabFilter?: string;
  onVisibleRowsChange?: (rows: TData[]) => void;
  autoResetPageIndex?: boolean;
  customFilterFn?: (item: TData, filterValue: string) => boolean;
  /** Fields to search in for local search (used when no backend search) */
  searchFields?: (keyof TData)[];
  /** Initial sorting state */
  initialSorting?: SortingState;
  /** Callback when sorting changes - use for server-side sorting */
  onSortingChange?: (sorting: SortingState) => void;
}

export type DataTableHook<TData> = ReturnType<typeof useDataTable<TData>>;

export function useDataTable<TData, TValue = unknown>(
  options: UseDataTableOptions<TData, TValue>
) {
  const {
    columns,
    data,
    tabs,
    pageSize = 10,
    initialTabFilter = 'all',
    onVisibleRowsChange,
    autoResetPageIndex = true,
    customFilterFn,
    searchFields,
    initialSorting = [],
    onSortingChange: onSortingChangeProp
  } = options;

  const [sorting, setSorting] = useState<SortingState>(initialSorting);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize
  });
  const [tabFilter, setTabFilter] = useState<string>(initialTabFilter);
  const [searchQuery, setSearchQuery] = useState<string>('');

  const filteredData = useMemo(() => {
    let result = data;

    // Apply tab filter
    if (tabFilter !== 'all') {
      if (customFilterFn) {
        result = result.filter((row) => customFilterFn(row, tabFilter));
      } else if (tabs) {
        result = result.filter(
          (row) => String(row[tabs.field as keyof TData]) === tabFilter
        );
      }
    }

    // Apply local search filter if searchFields are defined and there's a search query
    if (searchQuery && searchFields && searchFields.length > 0) {
      const lowerQuery = searchQuery.toLowerCase();
      result = result.filter((row) =>
        searchFields.some((field) => {
          const value = row[field];
          if (value == null) return false;
          return String(value).toLowerCase().includes(lowerQuery);
        })
      );
    }

    return result;
  }, [data, tabs, tabFilter, customFilterFn, searchQuery, searchFields]);

  const handleSortingChange = useCallback(
    (updater: SortingState | ((old: SortingState) => SortingState)) => {
      const newSorting =
        typeof updater === 'function' ? updater(sorting) : updater;
      setSorting(newSorting);
      onSortingChangeProp?.(newSorting);
    },
    [sorting, onSortingChangeProp]
  );

  const table = useReactTable({
    data: filteredData,
    columns,
    state: {
      sorting,
      columnFilters,
      pagination
    },
    onSortingChange: handleSortingChange,
    onColumnFiltersChange: setColumnFilters,
    onPaginationChange: setPagination,
    autoResetPageIndex,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel()
  });

  const totalRows = filteredData.length;
  const pageCount = table.getPageCount();
  const currentPage = pagination.pageIndex + 1;
  const startEntry = totalRows > 0 ? pagination.pageIndex * pageSize + 1 : 0;
  const endEntry = Math.min((pagination.pageIndex + 1) * pageSize, totalRows);

  const setSearchQuery_ = useCallback((value: string) => {
    setSearchQuery(value);
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
  }, []);

  const handleTabChange = useCallback(
    (value: string) => {
      setTabFilter(value);
      setPagination((prev) => ({ ...prev, pageIndex: 0 }));
    },
    [setPagination, setTabFilter]
  );

  const goToNextPage = () => {
    table.nextPage();
  };

  const goToPreviousPage = () => {
    table.previousPage();
  };

  const goToPage = (page: number) => {
    const pageIndex = Math.max(0, Math.min(page - 1, pageCount - 1));
    setPagination((prev) => ({ ...prev, pageIndex }));
  };

  const setPageSize = (size: number) => {
    setPagination({ pageIndex: 0, pageSize: size });
  };

  const canGoNext = table.getCanNextPage();
  const canGoPrevious = table.getCanPreviousPage();

  useEffect(() => {
    if (autoResetPageIndex) {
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
  }, [autoResetPageIndex, filteredData.length, setPagination]);

  useEffect(() => {
    if (!onVisibleRowsChange) {
      return;
    }
    const visibleRows = table.getRowModel().rows.map((row) => row.original);
    onVisibleRowsChange(visibleRows);
  }, [
    columnFilters,
    filteredData,
    onVisibleRowsChange,
    pagination,
    sorting,
    tabFilter,
    table
  ]);

  return {
    table,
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
    sorting
  };
}
