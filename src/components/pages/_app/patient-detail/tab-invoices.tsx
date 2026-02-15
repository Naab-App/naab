import type { MouseEvent } from 'react';
import type { InvoiceListItem } from '@/api/invoices/types';
import { DataTableActionBar } from '@/components/common/data-table/data-table-action-bar';
import { DataTableCore } from '@/components/common/data-table/data-table-core';
import { DataTablePagination } from '@/components/common/data-table/data-table-pagination';
import { DeleteInvoiceDialog } from '@/components/dialogts/pages/_app/sales/sales-table-section/delete-invoice-dialog';
import { InvoicePaymentsExpansionRow } from '@/components/pages/_app/sales/sales-table-section/invoice-payments-expansion-row';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { usePatientInvoicesTable } from '@/hooks/pages/_app/patient-detail/invoices-table';
import { cn } from '@/utils/common/cn';

interface TabInvoicesProps {
  patientDetail: PatientDetailHook;
}

export function TabInvoices(props: TabInvoicesProps) {
  const patientInvoicesTable = usePatientInvoicesTable({
    patientDetail: props.patientDetail
  });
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
      patientInvoicesTable.invoicesTable.isRowExpanded(invoice.id) &&
        'bg-background-surface/20'
    );
  const isInvoiceRowExpanded = (invoice: InvoiceListItem) =>
    patientInvoicesTable.invoicesTable.isRowExpanded(invoice.id);
  const renderInvoiceExpandedRow = (
    invoice: InvoiceListItem,
    colSpan: number
  ) => (
    <InvoicePaymentsExpansionRow
      payments={invoice.payments}
      colSpan={colSpan}
      invoiceId={invoice.id}
    />
  );

  return (
    <>
      <div className="flex flex-col h-full w-full overflow-hidden px-0">
        <div className="mt-2 md:mt-4 max-md:mb-1 shrink-0">
          <DataTableActionBar
            dataTable={patientInvoicesTable.dataTable}
            searchPlaceholder={
              patientInvoicesTable.invoicesTable.labels.searchPlaceholder
            }
            onSearchChange={patientInvoicesTable.invoicesTable.onSearchChange}
            advancedFilters={patientInvoicesTable.advancedFilters}
          />
        </div>
        <div className="mt-3 md:mt-6 flex-1 min-h-0">
          <DataTableCore
            dataTable={patientInvoicesTable.dataTable}
            labels={patientInvoicesTable.invoicesTable.labels}
            rowActions={patientInvoicesTable.invoicesTable.rowActions}
            onRowClick={patientInvoicesTable.handleRowClick}
            isRowClickable={isInvoiceRowClickable}
            shouldIgnoreRowClick={shouldIgnoreInvoiceRowClick}
            getRowClassName={getInvoiceRowClassName}
            isRowExpanded={isInvoiceRowExpanded}
            canExpand={patientInvoicesTable.invoicesTable.canExpand}
            renderExpandedRow={renderInvoiceExpandedRow}
          />
        </div>
        <div className="shrink-0 mt-auto">
          <DataTablePagination
            dataTable={patientInvoicesTable.dataTable}
            labels={patientInvoicesTable.invoicesTable.labels}
          />
        </div>
      </div>
      <DeleteInvoiceDialog
        deleteInvoiceDialog={patientInvoicesTable.deleteInvoiceDialog}
      />
    </>
  );
}
