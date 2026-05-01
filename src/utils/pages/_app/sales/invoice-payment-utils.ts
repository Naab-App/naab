import type {
  InvoiceListItem,
  InvoicePayment
} from '@/lib/convex/data/invoices';

type InvoicePaymentWithTimestamp = Pick<InvoicePayment, 'receivedAt'>;
type InvoiceStatusTranslator = (key: string) => string;

export function getInvoiceStatusLabel(
  status: InvoiceListItem['status'],
  t: InvoiceStatusTranslator
): string {
  const key = `sales.table.tabs.${status}`;
  const label = t(key);

  return label === key ? status : label;
}

export function getInvoicePaymentTimestamp(
  payment: InvoicePaymentWithTimestamp
): number {
  return new Date(payment.receivedAt).getTime();
}

export function getLatestInvoicePayment<
  TPayment extends InvoicePaymentWithTimestamp
>(payments: TPayment[]): TPayment | null {
  return payments.reduce<TPayment | null>((latest, current) => {
    if (!latest) {
      return current;
    }

    return getInvoicePaymentTimestamp(current) >
      getInvoicePaymentTimestamp(latest)
      ? current
      : latest;
  }, null);
}

export function getInvoicePaymentReceiptNumber(
  payment: InvoicePayment | null
): string {
  if (!payment) {
    return '-';
  }

  const paymentWithNumber = payment as InvoicePayment & {
    paymentNumber?: number;
  };

  if (paymentWithNumber.paymentNumber) {
    return `PAYMENT-${paymentWithNumber.paymentNumber}`;
  }

  return payment.reference ?? payment.id;
}

export function isPrintableInvoicePayment(payment: InvoicePayment): boolean {
  return !payment.isReadOnly && payment.sourceType !== 'patient_balance';
}
