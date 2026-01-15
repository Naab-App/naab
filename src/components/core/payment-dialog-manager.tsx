import { PaymentDialog } from '@/components/pages/_app/sales/payment-dialog';
import { usePaymentDialog } from '@/hooks/pages/_app/sales';

export function PaymentDialogManager() {
  const paymentDialog = usePaymentDialog();

  return <PaymentDialog paymentDialog={paymentDialog} />;
}
