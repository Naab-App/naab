import type { InvoiceListItem } from '@/lib/convex/data/invoices';

export interface PaymentPreviewHint {
  paymentId?: string;
  paidAt?: Date;
  amountPaid?: number;
  amountReceived?: number;
  changeMoney?: number;
  paymentMethod?: string | null;
}

export interface PreviewPaymentReceiptOptions {
  invoice: InvoiceListItem;
  paymentHint?: PaymentPreviewHint;
}
