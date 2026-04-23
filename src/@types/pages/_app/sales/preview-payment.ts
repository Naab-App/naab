import type { InvoiceListItem } from '@/lib/convex/api';
import type { QueryClient } from '@/lib/convex/live-state';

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
  queryClient?: QueryClient;
  paymentHint?: PaymentPreviewHint;
}
