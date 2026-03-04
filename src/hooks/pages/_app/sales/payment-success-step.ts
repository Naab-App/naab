import { useCallback, useState } from 'react';
import type { UsePaymentDialogHook } from '@/hooks/pages/_app/sales/payment-dialog';

interface UsePaymentSuccessStepOptions {
  paymentDialog: UsePaymentDialogHook;
}

export type UsePaymentSuccessStepHook = ReturnType<
  typeof usePaymentSuccessStep
>;

export function usePaymentSuccessStep(options: UsePaymentSuccessStepOptions) {
  const [isPrinting, setIsPrinting] = useState(false);

  const handlePrintReceipt = useCallback(async () => {
    setIsPrinting(true);
    try {
      await options.paymentDialog.handlePrintReceipt();
    } finally {
      setIsPrinting(false);
    }
  }, [options.paymentDialog]);

  return {
    isPrinting,
    handlePrintReceipt
  };
}
