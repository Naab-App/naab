import { PaymentDialog } from '@/components/dialogts/core/payment-dialog/payment-dialog';
import { usePaymentDialog } from '@/hooks/pages/_app/sales/payment-dialog';

export function PaymentDialogManager() {
  const paymentDialog = usePaymentDialog();

  return <PaymentDialog paymentDialog={paymentDialog} />;
}
