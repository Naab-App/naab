import { zodResolver } from '@hookform/resolvers/zod';
import { useCallback, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';

import type { UsePaymentDialogHook } from './payment-dialog';

const MAX_AMOUNT = 99999;

function createCashPaymentSchema(errorMessage: string) {
  return z.object({
    amount: z.number().gt(0, { message: errorMessage }).max(MAX_AMOUNT)
  });
}

type CashPaymentFormValues = z.infer<ReturnType<typeof createCashPaymentSchema>>;

export type UseCashPaymentStepHook = ReturnType<typeof useCashPaymentStep>;

interface UseCashPaymentStepOptions {
  paymentDialog: UsePaymentDialogHook;
}

export function useCashPaymentStep(options: UseCashPaymentStepOptions) {
  const { t } = useTranslation();
  const [hasError, setHasError] = useState(false);
  const [isSuccessLoading, setIsSuccessLoading] = useState(false);

  const schema = useMemo(
    () =>
      createCashPaymentSchema(
        t('sales.paymentDialog.cashStep.amountMustBeGreaterThanZero' as never)
      ),
    [t]
  );

  const form = useForm<CashPaymentFormValues>({
    defaultValues: {
      amount: 0
    },
    resolver: zodResolver(schema),
    mode: 'onSubmit',
    reValidateMode: 'onSubmit'
  });

  const handleAmountChange = useCallback(
    (value: string) => {
      const numericValue = parseFloat(value) || 0;
      form.setValue('amount', numericValue);
      options.paymentDialog.setCashAmount(value);

      // Clear error when user starts typing a valid amount
      if (numericValue > 0 && hasError) {
        setHasError(false);
        form.clearErrors('amount');
      }
    },
    [form, options.paymentDialog, hasError]
  );

  const handleSubmit = useCallback(async (): Promise<boolean> => {
    const isValid = await form.trigger('amount');

    if (!isValid) {
      setHasError(true);
      return false;
    }

    setHasError(false);
    const success = await options.paymentDialog.handlePay();
    
    // Keep loading state if payment was successful to prevent visual jarring
    // during the transition to the next step
    if (success) {
      setIsSuccessLoading(true);
    }
    
    return success;
  }, [form, options.paymentDialog]);

  const errorMessage = form.formState.errors.amount?.message;

  // Combined loading state: show loading during mutation OR after successful payment
  const isLoading = options.paymentDialog.isPaymentPending || isSuccessLoading;

  return {
    form,
    hasError,
    errorMessage,
    handleAmountChange,
    handleSubmit,
    maxAmount: MAX_AMOUNT,
    isLoading
  };
}
