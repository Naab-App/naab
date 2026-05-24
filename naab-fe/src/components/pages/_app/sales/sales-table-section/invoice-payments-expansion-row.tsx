import type {
  InvoiceListItem,
  InvoicePayment
} from '@/lib/convex/data/invoices';
import { PaymentHistoryRow } from '@/components/pages/_app/sales/sales-table-section/payment-history-row';
import { InvoicePaymentRefundDialog } from '@/components/pages/_app/sales/sales-table-section/invoice-payment-refund-dialog';
import { InvoicePaymentUpdateAmountDialog } from '@/components/pages/_app/sales/sales-table-section/invoice-payment-update-amount-dialog';
import { useInvoicePaymentsExpansionRow } from '@/hooks/pages/_app/sales/invoice-payments-expansion-row';

interface InvoicePaymentsExpansionRowProps {
  payments?: InvoicePayment[];
  colSpan: number;
  invoice?: InvoiceListItem;
  highlightedPaymentId?: string;
  onPaymentHighlightHandled?: () => void;
}

export function InvoicePaymentsExpansionRow(
  props: InvoicePaymentsExpansionRowProps
) {
  const expansionRow = useInvoicePaymentsExpansionRow({
    payments: props.payments,
    invoice: props.invoice
  });

  return (
    <>
      <PaymentHistoryRow
        payments={expansionRow.records}
        isLoading={expansionRow.isLoading}
        colSpan={props.colSpan}
        highlightedPaymentId={props.highlightedPaymentId}
        onPreviewReceipt={expansionRow.handlePreviewReceipt}
        onHighlightHandled={props.onPaymentHighlightHandled}
        onRefund={expansionRow.onRefund}
        onUpdateAmount={expansionRow.onUpdateAmount}
      />
      <InvoicePaymentRefundDialog expansionRow={expansionRow} />
      <InvoicePaymentUpdateAmountDialog expansionRow={expansionRow} />
    </>
  );
}
