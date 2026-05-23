import type { InvoiceListItem } from '@/lib/convex/data/invoices';
import { parseNumeric } from '@/utils/common/currency';

export function getInvoiceUpdatedAtTime(
  invoice: Pick<InvoiceListItem, 'updatedAt'>
) {
  const time = Date.parse(invoice.updatedAt);

  return Number.isFinite(time) ? time : 0;
}

export function isInvoiceAtLeastAsFresh(
  candidate: InvoiceListItem,
  current: InvoiceListItem
) {
  return getInvoiceUpdatedAtTime(candidate) >= getInvoiceUpdatedAtTime(current);
}

export function isPrintablePayment(payment: {
  sourceType?: string;
  isReadOnly?: boolean;
}) {
  return !payment.isReadOnly && payment.sourceType !== 'patient_balance';
}

export function normalizeInvoiceTreatmentQuantity(
  quantity: number | string | null | undefined
) {
  return Math.max(1, Math.floor(parseNumeric(quantity ?? 1)));
}
