import { useEffect, useMemo, useRef, useState } from 'react';

import type { ColumnDef } from '@tanstack/react-table';

import type { InvoiceListItem } from '@/api/invoices/types';
import {
  DataTableActionBar,
  DataTableCore,
  DataTablePagination,
  DataTableTabs
} from '@/components/common/data-table';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { useDataTable } from '@/hooks/common/data-table';
import { useColumnSettings } from '@/hooks/common/use-column-settings';
import {
  useDeleteInvoiceDialog,
  usePaymentDialog,
  useSalesTable
} from '@/hooks/pages/_app/sales';
import { cn } from '@/utils/common';

import { DeleteInvoiceDialog } from './delete-invoice-dialog';
import { InvoicePaymentsExpansionRow } from './invoice-payments-expansion-row';

const SALES_TABLE_ID = 'sales';

interface SalesTableSectionProps {
  onOpenExportDialog?: () => void;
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

function getColumnHeader<TData, TValue>(
  column: ColumnDef<TData, TValue>
): string {
  if (typeof column.header === 'string') {
    return column.header;
  }
  return getColumnId(column);
}

export function SalesTableSection(props: SalesTableSectionProps) {
  const deleteInvoiceDialog = useDeleteInvoiceDialog();
  const salesTable = useSalesTable({
    onDeleteInvoice: deleteInvoiceDialog.openDialog,
    onOpenExportDialog: props.onOpenExportDialog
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
  const tableData = shouldHoldData ? stableData : salesTable.data;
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

  return (
    <>
      <div
        className="flex flex-col h-full w-full overflow-hidden px-4 pb-4 md:pb-4"
        aria-busy={isDataFetching}
      >
        <DataTableTabs
          dataTable={{ ...dataTable, handleTabChange }}
          tabs={salesTable.tabs.tabs}
          allLabel={salesTable.labels.allTabLabel}
        />
        <div className="mt-2 md:mt-4 max-md:mb-1 shrink-0">
          <DataTableActionBar
            dataTable={dataTable}
            action={salesTable.action ?? undefined}
            entriesKey={salesTable.labels.entriesKey}
            entriesIcon={salesTable.labels.entriesIcon}
            searchPlaceholder={salesTable.labels.searchPlaceholder}
            onSearchChange={salesTable.onSearchChange}
            columnSettings={columnSettings}
          />
        </div>
        <div className="mt-3 md:mt-6 flex-1 min-h-0 relative">
          {shouldShowLoadingState ? (
            <div className="flex h-full items-center justify-center rounded-xl bg-background/40 animate-in fade-in duration-200">
              <LoadingSpinner color="primary" size="xs" removePadding />
              <span className="sr-only">Loading</span>
            </div>
          ) : (
            <>
              <DataTableCore
                dataTable={dataTable}
                emptyTitle={salesTable.labels.emptyTitle}
                emptyDescription={salesTable.labels.emptyDescription}
                emptyIcon={salesTable.labels.emptyIcon}
                rowActions={salesTable.rowActions}
                onRowClick={shouldHoldData ? undefined : handleRowClick}
                isRowClickable={(invoice) => invoice.status !== 'cancelled'}
                shouldIgnoreRowClick={(_invoice, event) => {
                  const target = event.target as HTMLElement;
                  return target.closest('button') !== null;
                }}
                getRowClassName={(invoice) =>
                  cn(
                    'hover:bg-background-surface/30',
                    invoice.status === 'cancelled' && 'opacity-60',
                    salesTable.isRowExpanded(invoice.id) &&
                      'bg-background-surface/20'
                  )
                }
                isRowExpanded={(invoice) =>
                  salesTable.isRowExpanded(invoice.id)
                }
                canExpand={salesTable.canExpand}
                renderExpandedRow={(invoice, colSpan) => (
                  <InvoicePaymentsExpansionRow
                    payments={invoice.payments}
                    colSpan={colSpan}
                    invoiceId={invoice.id}
                  />
                )}
                onColumnReorder={columnSettings.reorderColumns}
              />
              <div
                className={cn(
                  'absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-background/40 backdrop-blur-sm transition-all duration-300 ease-out',
                  shouldHoldData
                    ? 'opacity-100 visible'
                    : 'opacity-0 invisible pointer-events-none'
                )}
                role="status"
                aria-live="polite"
              >
                <LoadingSpinner color="primary" size="xs" removePadding />
                <span className="sr-only">Loading</span>
              </div>
            </>
          )}
        </div>
        <div
          className={cn(
            'shrink-0 mt-auto transition-opacity duration-200',
            (shouldHoldData || shouldShowLoadingState) &&
              'pointer-events-none opacity-50'
          )}
        >
          <DataTablePagination
            dataTable={dataTable}
            previousLabel={salesTable.labels.previousLabel}
            nextLabel={salesTable.labels.nextLabel}
            documentsKey={salesTable.labels.documentsKey}
          />
        </div>
      </div>
      <DeleteInvoiceDialog deleteInvoiceDialog={deleteInvoiceDialog} />
    </>
  );
}
