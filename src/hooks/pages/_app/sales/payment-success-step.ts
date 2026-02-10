import { useCallback, useState } from 'react';

import type { UsePaymentDialogHook } from './payment-dialog';

interface UsePaymentSuccessStepProps {
  paymentDialog: UsePaymentDialogHook;
}

export type UsePaymentSuccessStepHook = ReturnType<
  typeof usePaymentSuccessStep
>;

export function usePaymentSuccessStep(props: UsePaymentSuccessStepProps) {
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
