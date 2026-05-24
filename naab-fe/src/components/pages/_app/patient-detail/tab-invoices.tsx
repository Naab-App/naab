import type { InvoiceListItem } from '@/lib/convex/data/invoices';
import { DataTablePage } from '@/components/common/data-table/data-table-page/data-table-page';
import { InvoicePaymentsExpansionRow } from '@/components/pages/_app/sales/sales-table-section/invoice-payments-expansion-row';
import type { PatientInvoicesTableHook } from '@/hooks/pages/_app/patient-detail/invoices-table';

interface TabInvoicesProps {
  patientInvoicesTable: PatientInvoicesTableHook;
}

export function TabInvoices(props: TabInvoicesProps) {
  const renderExpandedInvoiceRow = (
    invoice: InvoiceListItem,
    colSpan: number
  ) => (
    <InvoicePaymentsExpansionRow
      payments={invoice.payments}
      colSpan={colSpan}
      invoice={invoice}
    />
  );

  return (
    <DataTablePage
      {...props.patientInvoicesTable.dataTablePageProps}
      renderExpandedRow={renderExpandedInvoiceRow}
    />
  );
}
