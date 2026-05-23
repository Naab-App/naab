import type { InvoiceListItem, InvoicePayment } from '@/lib/convex/data/invoices';
import type { PaymentRecord } from '@/hooks/pages/_app/sales/sales-table';
import { parseNumeric } from '@/utils/common/currency';
import {
  getInvoicePaymentReceiptNumber,
  isPrintableInvoicePayment
} from '@/utils/pages/_app/sales/invoice-payment-utils';

export function paymentEditWouldOverpayInvoice(
  invoice: InvoiceListItem,
  currentGrossAmount: number,
  parsedAmount: number
): boolean {
  const totalCents = Math.round(parseNumeric(invoice.totalAmount) * 100);
  const paidCents = Math.round(parseNumeric(invoice.paidAmount) * 100);
  const currentCents = Math.round(currentGrossAmount * 100);
  const maxAllowedCents = totalCents - paidCents + currentCents;
  const parsedCents = Math.round(parsedAmount * 100);

  return parsedCents > maxAllowedCents;
}

export function mapInvoicePaymentToRecord(
  payment: InvoicePayment
): PaymentRecord {
  const paidByPatientName =
    typeof payment.paidByPatientName === 'string'
      ? payment.paidByPatientName.trim()
      : '';

  return {
    id: payment.id,
    amount: parseNumeric(payment.amount),
    paymentDate: payment.receivedAt,
    paymentMethod: payment.paymentMethod,
    receiptNumber: getInvoicePaymentReceiptNumber(payment),
    paidByPatientName: paidByPatientName.length > 0 ? paidByPatientName : '-',
    isReadOnly: !isPrintableInvoicePayment(payment)
  };
}
