import type { PaymentRecord } from '@/@types/pages/_app/sales/payment-record';

export interface PaymentHistoryRowProps {
  payments: PaymentRecord[];
  isLoading?: boolean;
  colSpan: number;
  highlightedPaymentId?: string;
  onRefund?: (paymentId: string) => void;
  onUpdateAmount?: (paymentId: string) => void;
  onPreviewReceipt?: (paymentId: string) => void;
  onHighlightHandled?: () => void;
}

export interface PaymentHistoryRowState {
  canPreviewReceipt: boolean;
  canUpdateAmount: boolean;
  canRefund: boolean;
  isHighlighted: boolean;
}
