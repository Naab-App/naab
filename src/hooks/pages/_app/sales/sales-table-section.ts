import { type MouseEvent, useEffect, useMemo, useRef, useState } from 'react';
import type { InvoiceListItem } from '@/api/invoices/types';
import type { ColumnDef } from '@tanstack/react-table';
import { deriveFilterFields } from '@/components/common/data-table/advanced-filters/derive-filter-fields';
import { useDataTable } from '@/hooks/common/data-table';
import { useAdvancedFilters } from '@/hooks/common/use-advanced-filters';
import { useColumnSettings } from '@/hooks/common/use-column-settings';
import { useDeleteInvoiceDialog } from '@/hooks/pages/_app/sales/delete-invoice-dialog';
import { usePaymentDialog } from '@/hooks/pages/_app/sales/payment-dialog';
import { useSalesTable } from '@/hooks/pages/_app/sales/sales-table';
import { cn } from '@/utils/common/cn';

const SALES_TABLE_ID = 'sales';

function getColumnId<TData, TValue>(column: ColumnDef<TData, TValue>): string {
  if ('accessorKey' in column && column.accessorKey) {
    return String(column.accessorKey);
  }
  if ('id' in column && column.id) {
    return column.id;
  }

  return '';
}

function getColumnHeader<TData, TValue>(
  column: ColumnDef<TData, TValue>
): string {
  if (typeof column.header === 'string') {
    return column.header;
  }

  return getColumnId(column);
}

interface UseSalesTableSectionOptions {
  onOpenExportDialog?: () => void;
}

export type SalesTableSectionHook = ReturnType<typeof useSalesTableSection>;

export function useSalesTableSection(options: UseSalesTableSectionOptions) {
  const deleteInvoiceDialog = useDeleteInvoiceDialog();
  const salesTable = useSalesTable({
    onDeleteInvoice: deleteInvoiceDialog.openDialog,
    onOpenExportDialog: options.onOpenExportDialog
  });
  const paymentDialog = usePaymentDialog();

  const isDataFetching = salesTable.isFetching ?? salesTable.isLoading ?? false;
  const [stableData, setStableData] = useState<InvoiceListItem[]>(
    salesTable.data
  );

  useEffect(() => {
    if (!isDataFetching || salesTable.data.length > 0) {
      setStableData(salesTable.data);
    }
  }, [isDataFetching, salesTable.data]);

  const shouldHoldData =
    isDataFetching && salesTable.data.length === 0 && stableData.length > 0;
  const rawTableData = shouldHoldData ? stableData : salesTable.data;
  const runtimeColumns = salesTable.columns as ColumnDef<
    InvoiceListItem,
    unknown
  >[];

  const columnSettingsSignature = runtimeColumns
    .map((column) => `${getColumnId(column)}:${getColumnHeader(column)}`)
    .join('|');

  const columnSettingsColumnsRef = useRef<
    ColumnDef<InvoiceListItem, unknown>[]
  >([]);
  const columnSettingsSignatureRef = useRef('');

  if (columnSettingsSignatureRef.current !== columnSettingsSignature) {
    columnSettingsSignatureRef.current = columnSettingsSignature;
    columnSettingsColumnsRef.current = runtimeColumns.map((column) => ({
      accessorKey:
        'accessorKey' in column && column.accessorKey
          ? column.accessorKey
          : undefined,
      id: 'id' in column ? column.id : undefined,
      header: getColumnHeader(column)
    })) as ColumnDef<InvoiceListItem, unknown>[];
  }

  const columnSettingsColumns = columnSettingsColumnsRef.current;

  const columnSettings = useColumnSettings({
    tableId: SALES_TABLE_ID,
    columns: columnSettingsColumns
  });

  const orderedColumns = useMemo(() => {
    if (columnSettings.isLoading) {
      return runtimeColumns;
    }

    const columnMap = new Map(
      runtimeColumns.map((col) => [getColumnId(col), col])
    );
    const settingsColumnIds = new Set(
      columnSettings.columns.map((col) => col.id)
    );
    const orderedCols: ColumnDef<InvoiceListItem, unknown>[] = [];

    for (const setting of columnSettings.columns) {
      if (!setting.visible) {
        continue;
      }
      const col = columnMap.get(setting.id);
      if (col) {
        orderedCols.push(col);
      }
    }

    for (const col of runtimeColumns) {
      const colId = getColumnId(col);
      if (colId === 'actions') {
        orderedCols.push(col);
      } else if (!settingsColumnIds.has(colId)) {
        orderedCols.push(col);
      }
    }

    return orderedCols;
  }, [columnSettings.columns, columnSettings.isLoading, runtimeColumns]);

  const resolvedFilterFields = useMemo(
    () => deriveFilterFields(runtimeColumns, rawTableData),
    [runtimeColumns, rawTableData]
  );

  const advancedFilters = useAdvancedFilters({ fields: resolvedFilterFields });

  const tableData = useMemo(() => {
    if (!advancedFilters.isActive || resolvedFilterFields.length === 0) {
      return rawTableData;
    }

    return advancedFilters.filterData(rawTableData);
  }, [advancedFilters.isActive, advancedFilters.filterData, rawTableData, resolvedFilterFields.length]);

  const dataTable = useDataTable({
    columns: orderedColumns,
    data: tableData,
    tabs: salesTable.tabs,
    initialTabFilter: salesTable.tabFilter,
    autoResetPageIndex: false,
    searchFields: salesTable.searchFields,
    initialSorting: salesTable.initialSorting,
    onSortingChange: salesTable.onSortingChange,
    serverPagination: salesTable.serverPagination
  });

  const {
    handleTabChange: dataTableHandleTabChange,
    tabFilter: dataTableTabFilter
  } = dataTable;

  useEffect(() => {
    if (dataTableTabFilter === salesTable.tabFilter) {
      return;
    }
    dataTableHandleTabChange(salesTable.tabFilter);
  }, [dataTableHandleTabChange, dataTableTabFilter, salesTable.tabFilter]);

  const handleRowClick = (invoice: InvoiceListItem) => {
    paymentDialog.openDialog(invoice);
  };

  const handleTabChange = (value: string) => {
    if (value === dataTable.tabFilter) {
      return;
    }
    dataTable.handleTabChange(value);
    salesTable.handleTabFilterChange(value);
  };

  const shouldShowLoadingState =
    isDataFetching && stableData.length === 0 && salesTable.data.length === 0;
  const isInvoiceRowClickable = (invoice: InvoiceListItem) =>
    invoice.status !== 'cancelled';
  const shouldIgnoreInvoiceRowClick = (
    _invoice: InvoiceListItem,
    event: MouseEvent<HTMLTableRowElement>
  ) => {
    const target = event.target as HTMLElement;

    return target.closest('button') !== null;
  };
  const getInvoiceRowClassName = (invoice: InvoiceListItem) =>
    cn(
      'hover:bg-background-surface/30',
      invoice.status === 'cancelled' && 'opacity-60',
      salesTable.isRowExpanded(invoice.id) && 'bg-background-surface/20'
    );
  const isInvoiceRowExpanded = (invoice: InvoiceListItem) =>
    salesTable.isRowExpanded(invoice.id);

  return {
    deleteInvoiceDialog,
    salesTable,
    dataTable,
    columnSettings,
    advancedFilters: resolvedFilterFields.length > 0 ? advancedFilters : undefined,
    isDataFetching,
    shouldHoldData,
    shouldShowLoadingState,
    handleRowClick,
    handleTabChange,
    isInvoiceRowClickable,
    shouldIgnoreInvoiceRowClick,
    getInvoiceRowClassName,
    isInvoiceRowExpanded
  };
}
