import type { MouseEvent } from 'react';
import type { InvoiceListItem } from '@/api/invoices/types';
import { DataTablePage } from '@/components/common/data-table/data-table-page';
import { DeleteInvoiceDialog } from '@/components/dialogts/pages/_app/sales/sales-table-section/delete-invoice-dialog';
import { InvoicePaymentsExpansionRow } from '@/components/pages/_app/sales/sales-table-section/invoice-payments-expansion-row';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { usePatientInvoicesTable } from '@/hooks/pages/_app/patient-detail/invoices-table';
import { cn } from '@/utils/common/cn';

interface TabInvoicesProps {
  patientDetail: PatientDetailHook;
  showInitialSkeleton?: boolean;
}

export function TabInvoices(props: TabInvoicesProps) {
  const patientInvoicesTable = usePatientInvoicesTable({
    patientDetail: props.patientDetail
  });

  const { invoicesTable } = patientInvoicesTable;

  const renderExpandedInvoiceRow = (
    invoice: InvoiceListItem,
    colSpan: number
  ) => (
    <InvoicePaymentsExpansionRow
      payments={invoice.payments}
      colSpan={colSpan}
      invoiceId={invoice.id}
      invoice={invoice}
    />
  );

  const shouldIgnoreRowClick = (
    _invoice: InvoiceListItem,
    event: MouseEvent<HTMLTableRowElement>
  ) => (event.target as HTMLElement).closest('button') !== null;

  const getRowClassName = (invoice: InvoiceListItem) =>
    cn(
      'hover:bg-background-surface/30',
      invoice.status === 'cancelled' && 'opacity-60',
      invoicesTable.isRowExpanded(invoice.id) && 'bg-background-surface/20'
    );

  return (
    <>
      <DataTablePage
        tableId="patient-invoices"
        columns={invoicesTable.columns}
        data={invoicesTable.data}
        isLoading={invoicesTable.isLoading}
        isFetching={invoicesTable.isFetching}
        rowActions={invoicesTable.rowActions}
        labels={invoicesTable.labels}
        advancedFilters={patientInvoicesTable.advancedFilters}
        onSearchChange={patientInvoicesTable.onSearchChange}
        onRowClick={patientInvoicesTable.handleRowClick}
        canExpand={invoicesTable.canExpand}
        isRowExpanded={(invoice) => invoicesTable.isRowExpanded(invoice.id)}
        renderExpandedRow={renderExpandedInvoiceRow}
        shouldIgnoreRowClick={shouldIgnoreRowClick}
        getRowClassName={getRowClassName}
        columnSortMapping={invoicesTable.serverSort.columnSortMapping}
        onSortingChange={invoicesTable.serverSort.onSortingChange}
        containerClassName="px-0"
        showInitialSkeleton={props.showInitialSkeleton}
      />
      <DeleteInvoiceDialog
        deleteInvoiceDialog={patientInvoicesTable.deleteInvoiceDialog}
      />
    </>
  );
}
