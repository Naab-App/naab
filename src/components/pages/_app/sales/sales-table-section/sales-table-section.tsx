import { useEffect, useState } from 'react';

import type { InvoiceListItem } from '@/api/invoices/types';

import { DeleteInvoiceDialog } from './delete-invoice-dialog';
import { SalesDataTable } from './sales-data-table';
import {
  DataTableActionBar,
  DataTablePagination,
  DataTableTabs
} from '@/components/common/data-table';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { useDataTable } from '@/hooks/common/data-table';
import {
  useDeleteInvoiceDialog,
  usePaymentDialog,
  useSalesTable
} from '@/hooks/pages/_app/sales';
import { cn } from '@/utils/common';

export function SalesTableSection() {
  const deleteInvoiceDialog = useDeleteInvoiceDialog();
  const salesTable = useSalesTable({
    onDeleteInvoice: deleteInvoiceDialog.openDialog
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
    isDataFetching &&
    salesTable.data.length === 0 &&
    stableData.length > 0;
  const tableData = shouldHoldData ? stableData : salesTable.data;

  const dataTable = useDataTable({
    columns: salesTable.columns,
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
            entriesKey={salesTable.labels.entriesKey}
            entriesIcon={salesTable.labels.entriesIcon}
            onSearchChange={salesTable.onSearchChange}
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
              <SalesDataTable
                dataTable={dataTable}
                emptyTitle={salesTable.labels.emptyTitle}
                emptyDescription={salesTable.labels.emptyDescription}
                emptyIcon={salesTable.labels.emptyIcon}
                onRowClick={shouldHoldData ? undefined : handleRowClick}
                isRowExpanded={salesTable.isRowExpanded}
                canExpand={salesTable.canExpand}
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
