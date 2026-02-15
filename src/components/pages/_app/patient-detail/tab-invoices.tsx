import type { InvoiceListItem } from '@/api/invoices/types';
import { DataTablePage } from '@/components/common/data-table/data-table-page';
import { DeleteInvoiceDialog } from '@/components/dialogts/pages/_app/sales/sales-table-section/delete-invoice-dialog';
import { InvoicePaymentsExpansionRow } from '@/components/pages/_app/sales/sales-table-section/invoice-payments-expansion-row';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { usePatientInvoicesTable } from '@/hooks/pages/_app/patient-detail/invoices-table';

interface TabInvoicesProps {
  patientDetail: PatientDetailHook;
}

export function TabInvoices(props: TabInvoicesProps) {
  const patientInvoicesTable = usePatientInvoicesTable({
    patientDetail: props.patientDetail
  });

  const renderExpandedInvoiceRow = (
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
      <DataTablePage
        columns={patientInvoicesTable.invoicesTable.columns}
        data={patientInvoicesTable.invoicesTable.data}
        isFetching={patientInvoicesTable.invoicesTable.isFetching}
        rowActions={patientInvoicesTable.invoicesTable.rowActions}
        labels={patientInvoicesTable.invoicesTable.labels}
        onRowClick={patientInvoicesTable.handleRowClick}
        canExpand={patientInvoicesTable.invoicesTable.canExpand}
        renderExpandedRow={renderExpandedInvoiceRow}
        searchFields={patientInvoicesTable.invoicesTable.searchFields}
        containerClassName="px-0"
      />
      <DeleteInvoiceDialog
        deleteInvoiceDialog={patientInvoicesTable.deleteInvoiceDialog}
      />
    </>
  );
}
