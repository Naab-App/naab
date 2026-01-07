import { useCallback, useEffect, useMemo, useState } from 'react';

import type {
  ColumnDef,
  ColumnFiltersState,
  PaginationState,
  RowSelectionState,
  SortingState
} from '@tanstack/react-table';
import {
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable
} from '@tanstack/react-table';

import type { DataTableTabsConfig } from '@/@types/common/data-table';

interface UseDataTableOptions<TData, TValue> {
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
  tabs?: DataTableTabsConfig<TData>;
  pageSize?: number;
  initialTabFilter?: string;
  onVisibleRowsChange?: (rows: TData[]) => void;
  autoResetPageIndex?: boolean;
}

export type DataTableHook<TData> = ReturnType<typeof useDataTable<TData>>;

export function useDataTable<TData, TValue = unknown>(
  options: UseDataTableOptions<TData, TValue>
) {
  const {
    columns,
    data,
    tabs,
    pageSize = 8,
    initialTabFilter = 'all',
    onVisibleRowsChange,
    autoResetPageIndex = true
  } = options;

  const [sorting, setSorting] = useState<SortingState>([]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize
  });
  const [tabFilter, setTabFilter] = useState<string>(initialTabFilter);

  const filteredData = useMemo(() => {
    if (!tabs || tabFilter === 'all') {
      return data;
    }
    return data.filter(
      (row) => String(row[tabs.field as keyof TData]) === tabFilter
    );
  }, [data, tabs, tabFilter]);

  const table = useReactTable({
    data: filteredData,
    columns,
    state: {
      sorting,
      rowSelection,
      columnFilters,
      pagination
    },
    enableRowSelection: true,
    onSortingChange: setSorting,
    onRowSelectionChange: setRowSelection,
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

  const handleTabChange = useCallback(
    (value: string) => {
      setTabFilter(value);
      setPagination((prev) => ({ ...prev, pageIndex: 0 }));
      setRowSelection({});
    },
    [setPagination, setRowSelection, setTabFilter]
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

  const selectedRows = table.getFilteredSelectedRowModel().rows;
  const selectedCount = selectedRows.length;
  const isAllSelected =
    totalRows > 0 && table.getIsAllPageRowsSelected();
  const isIndeterminate =
    !isAllSelected && table.getIsSomePageRowsSelected();

  const handleSelectAll = (checked: boolean) => {
    table.toggleAllPageRowsSelected(checked);
  };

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
    selectedRows,
    selectedCount,
    isAllSelected,
    isIndeterminate,
    handleSelectAll
  };
}
