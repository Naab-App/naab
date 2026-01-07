import type { InvoicePayment } from '@/api/invoices/types';
import type { PaymentRecord } from '@/hooks/pages/_app/sales/sales-table';
import { PaymentHistoryRow } from './payment-history-row';

interface InvoicePaymentsExpansionRowProps {
  payments?: InvoicePayment[];
  colSpan: number;
}

interface InvoicePaymentsExpansionRowComponentProps {
  props: InvoicePaymentsExpansionRowProps;
}

function mapInvoicePaymentToRecord(payment: InvoicePayment): PaymentRecord {
  // Use paymentNumber for display, with fallback to reference or id for backwards compatibility
  const paymentWithNumber = payment as InvoicePayment & { paymentNumber?: number };
  const receiptNumber = paymentWithNumber.paymentNumber
    ? `PAYMENT-${paymentWithNumber.paymentNumber}`
    : payment.reference ?? payment.id;

  return {
    id: payment.id,
    amount: payment.amount,
    paymentDate: payment.receivedAt,
    paymentMethod: payment.paymentMethod,
    receiptNumber
  };
}

export function InvoicePaymentsExpansionRow(
  componentProps: InvoicePaymentsExpansionRowComponentProps
) {
  const props = componentProps.props;
  const payments = props.payments ?? [];
  const records = payments
    .slice()
    .sort(
      (a, b) =>
        new Date(b.receivedAt).getTime() - new Date(a.receivedAt).getTime()
    )
    .map(mapInvoicePaymentToRecord);
  return <PaymentHistoryRow props={{ payments: records, colSpan: props.colSpan }} />;
}
