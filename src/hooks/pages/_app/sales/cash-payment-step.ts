import { useCallback, useMemo, useState } from 'react';

import { useForm } from '@tanstack/react-form';
import { useStore } from '@tanstack/react-store';
import { useTranslation } from 'react-i18next';

import {
  CASH_PAYMENT_MAX_AMOUNT,
  type CashPaymentFormSchema,
  createCashPaymentSchema
} from '@/schemas/pages/_app/sales';

import type { UsePaymentDialogHook } from './payment-dialog';

export type UseCashPaymentStepHook = ReturnType<typeof useCashPaymentStep>;

interface UseCashPaymentStepOptions {
  paymentDialog: UsePaymentDialogHook;
}

export function useCashPaymentStep(options: UseCashPaymentStepOptions) {
  const { t } = useTranslation();
  const [hasError, setHasError] = useState(false);

  const schema = useMemo(() => createCashPaymentSchema(t), [t]);

  const form = useForm({
    defaultValues: {
      amount: 0
    } as CashPaymentFormSchema,
    validators: {
      onSubmit: schema
    }
  });

  const handleAmountChange = useCallback(
    (value: string) => {
      const numericValue = parseFloat(value) || 0;
      form.setFieldValue('amount', numericValue);
      options.paymentDialog.setCashAmount(value);

      if (numericValue > 0 && hasError) {
        setHasError(false);
      }
    },
    [form, options.paymentDialog, hasError]
  );

  const validate = useCallback(async (): Promise<boolean> => {
    const amount = form.getFieldValue('amount');
    const result = schema.safeParse({ amount });
    const isValid = result.success;
    setHasError(!isValid);
    return isValid;
  }, [form, schema]);

  const handleSubmit = useCallback(async (): Promise<boolean> => {
    const isValid = await validate();

    if (!isValid) {
      return false;
    }

    return options.paymentDialog.handlePayOptimistic();
  }, [validate, options.paymentDialog]);

  const formErrors = useStore(form.store, (s) => s.errors);
  const errorMessage =
    formErrors.length > 0 ? String(formErrors[0]) : undefined;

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
