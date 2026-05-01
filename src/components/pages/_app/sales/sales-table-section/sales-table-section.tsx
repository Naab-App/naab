import type { InvoiceListItem } from '@/lib/convex/data/invoices';
import { DataTablePage } from '@/components/common/data-table/data-table-page/data-table-page';
import { InvoicePaymentsExpansionRow } from '@/components/pages/_app/sales/sales-table-section/invoice-payments-expansion-row';
import type { SalesTableSectionHook } from '@/hooks/pages/_app/sales/sales-table-section';

interface SalesTableSectionProps {
  salesTableSection: SalesTableSectionHook;
}

export function SalesTableSection(props: SalesTableSectionProps) {
  const renderExpandedInvoiceRow = (
    invoice: InvoiceListItem,
    colSpan: number
  ) => (
    <InvoicePaymentsExpansionRow
      payments={invoice.payments}
      colSpan={colSpan}
      invoice={invoice}
      highlightedPaymentId={
        invoice.id === props.salesTableSection.highlightedInvoiceId
          ? props.salesTableSection.highlightedPaymentId
          : undefined
      }
      onPaymentHighlightHandled={
        props.salesTableSection.handlePaymentHighlightHandled
      }
    />
  );

  return (
    <DataTablePage
      {...props.salesTableSection.dataTablePageProps}
      renderExpandedRow={renderExpandedInvoiceRow}
    />
  );
}
