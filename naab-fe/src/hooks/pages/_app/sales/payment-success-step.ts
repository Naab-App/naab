import { useCallback, useState } from 'react';
import type { UsePaymentDialogHook } from '@/hooks/pages/_app/sales/payment-dialog';

interface PaymentSuccessStepPropsHook {
  paymentDialog: UsePaymentDialogHook;
}

export function usePaymentSuccessStep(props: PaymentSuccessStepPropsHook) {
  const [isPrinting, setIsPrinting] = useState(false);

  const handlePrintReceipt = useCallback(async () => {
    setIsPrinting(true);
    try {
      await props.paymentDialog.handlePrintReceipt();
    } finally {
      setIsPrinting(false);
    }
  }, [props.paymentDialog]);

  return {
    isPrinting,
    handlePrintReceipt
  };
}
