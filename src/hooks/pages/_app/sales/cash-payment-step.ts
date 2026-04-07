import { useCallback, useEffect, useMemo, useState } from 'react';
import type { CashPaymentFormSchema } from '@/schemas/pages/_app/sales/cash-payment-step';
import {
  CASH_PAYMENT_MAX_AMOUNT,
  createCashPaymentSchema
} from '@/schemas/pages/_app/sales/cash-payment-step';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import type { UsePaymentDialogHook } from '@/hooks/pages/_app/sales/payment-dialog';

export type UseCashPaymentStepHook = ReturnType<typeof useCashPaymentStep>;

interface UseCashPaymentStepOptions {
  paymentDialog: UsePaymentDialogHook;
}

export function useCashPaymentStep(options: UseCashPaymentStepOptions) {
  const { t } = useTranslation();
  const [hasError, setHasError] = useState(false);

  const schema = useMemo(() => createCashPaymentSchema(t), [t]);

  const form = useForm<CashPaymentFormSchema>({
    defaultValues: {
      amount: 0
    },
    resolver: zodResolver(schema),
    mode: 'onSubmit',
    reValidateMode: 'onSubmit'
  });

  useEffect(() => {
    const numericValue = parseFloat(options.paymentDialog.cashAmount) || 0;
    form.setValue('amount', numericValue, { shouldValidate: false });
  }, [options.paymentDialog.cashAmount, form]);

  const handleAmountChange = useCallback(
    (value: string) => {
      const numericValue = parseFloat(value) || 0;
      form.setValue('amount', numericValue);
      options.paymentDialog.setCashAmount(value);

      if (numericValue > 0 && hasError) {
        setHasError(false);
        form.clearErrors('amount');
      }
    },
    [form, options.paymentDialog, hasError]
  );

  const validate = useCallback(async (): Promise<boolean> => {
    const isValid = await form.trigger('amount');
    setHasError(!isValid);

    return isValid;
  }, [form]);

  const handleSubmit = useCallback(async (): Promise<boolean> => {
    const isValid = await validate();

    if (!isValid) {
      return false;
    }

    return options.paymentDialog.handlePayOptimistic();
  }, [validate, options.paymentDialog]);

  const errorMessage = form.formState.errors.amount?.message;

  const isLoading = options.paymentDialog.isPaymentPending;

  return {
    form,
    hasError,
    errorMessage,
    handleAmountChange,
    validate,
    handleSubmit,
    maxAmount: CASH_PAYMENT_MAX_AMOUNT,
    isLoading
  };
}
