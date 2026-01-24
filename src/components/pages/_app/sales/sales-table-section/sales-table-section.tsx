import { useEffect } from 'react';

import type { InvoiceListItem } from '@/api/invoices/types';

import { DeleteInvoiceDialog } from './delete-invoice-dialog';
import { SalesDataTable } from './sales-data-table';
import {
  DataTableActionBar,
  DataTablePagination,
  DataTableTabs
} from '@/components/common/data-table';
import { useDataTable } from '@/hooks/common/data-table';
import {
  useDeleteInvoiceDialog,
  usePaymentDialog,
  useSalesTable
} from '@/hooks/pages/_app/sales';

export function SalesTableSection() {
  const deleteInvoiceDialog = useDeleteInvoiceDialog();
  const salesTable = useSalesTable({
    onDeleteInvoice: deleteInvoiceDialog.openDialog
  });
  const paymentDialog = usePaymentDialog();

  const dataTable = useDataTable({
    columns: salesTable.columns,
    data: salesTable.data,
    tabs: salesTable.tabs,
    pageSize: 8,
    initialTabFilter: salesTable.tabFilter,
    autoResetPageIndex: false
  });

  useEffect(() => {
    if (dataTable.tabFilter === salesTable.tabFilter) {
      return;
    }
    dataTable.handleTabChange(salesTable.tabFilter);
  }, [dataTable.handleTabChange, dataTable.tabFilter, salesTable.tabFilter]);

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

  return (
    <>
      <div className="flex flex-col h-full w-full px-4 md:px-6 pt-3 md:pt-4 pb-4 md:pb-6">
        <DataTableTabs
          dataTable={{ ...dataTable, handleTabChange }}
          tabs={salesTable.tabs.tabs}
          allLabel={salesTable.labels.allTabLabel}
        />
        <div className="mt-3 md:mt-4">
          <DataTableActionBar
            dataTable={dataTable}
            entriesLabel={salesTable.labels.entriesLabel}
            entriesIcon={salesTable.labels.entriesIcon}
            filtersConfig={salesTable.filtersConfig}
          />
        </div>
        <div className="mt-4 md:mt-6">
          <SalesDataTable
            dataTable={dataTable}
            emptyTitle={salesTable.labels.emptyTitle}
            emptyDescription={salesTable.labels.emptyDescription}
            emptyIcon={salesTable.labels.emptyIcon}
            onRowClick={handleRowClick}
            isRowExpanded={salesTable.isRowExpanded}
            canExpand={salesTable.canExpand}
          />
        </div>
        <DataTablePagination
          dataTable={dataTable}
          previousLabel={salesTable.labels.previousLabel}
          nextLabel={salesTable.labels.nextLabel}
        />
      </div>
      <DeleteInvoiceDialog deleteInvoiceDialog={deleteInvoiceDialog} />
    </>
  );
}
