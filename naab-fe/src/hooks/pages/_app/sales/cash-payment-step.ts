import { useCallback, useLayoutEffect, useMemo, useState } from 'react';
import type { CashPaymentFormSchema } from '@/schemas/pages/_app/sales/cash-payment-step';
import {
  CASH_PAYMENT_MAX_AMOUNT,
  createCashPaymentSchema
} from '@/schemas/pages/_app/sales/cash-payment-step';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import { useAppForm } from '@/hooks/common/app-form';
import type { UsePaymentDialogHook } from '@/hooks/pages/_app/sales/payment-dialog';

interface CashPaymentStepPropsHook {
  paymentDialog: UsePaymentDialogHook;
}

function parseCashAmount(value: string) {
  return parseFloat(value) || 0;
}

export function useCashPaymentStep(props: CashPaymentStepPropsHook) {
  const { t } = useTranslation();
  const [hasError, setHasError] = useState(false);

  const schema = useMemo(() => createCashPaymentSchema(t), [t]);
  const initialAmount = parseCashAmount(props.paymentDialog.cashAmount);

  const form = useAppForm<CashPaymentFormSchema>({
    defaultValues: {
      amount: initialAmount
    },
    resolver: zodResolver(schema),
    mode: 'onSubmit',
    reValidateMode: 'onSubmit'
  });

  useLayoutEffect(() => {
    const numericValue = parseCashAmount(props.paymentDialog.cashAmount);
    form.setValue('amount', numericValue, { shouldValidate: false });
  }, [props.paymentDialog.cashAmount, form]);

  const handleAmountChange = useCallback(
    (value: string) => {
      const numericValue = parseCashAmount(value);
      form.setValue('amount', numericValue);
      props.paymentDialog.setCashAmount(value);

      if (numericValue > 0 && hasError) {
        setHasError(false);
        form.clearErrors('amount');
      }
    },
    [form, props.paymentDialog, hasError]
  );

  const validate = useCallback((): boolean => {
    const amount = form.getValues('amount');
    const result = schema.safeParse({ amount });
    const isValid = result.success;
    setHasError(!isValid);

    if (isValid) {
      form.clearErrors('amount');
    } else {
      form.setError('amount', {
        type: 'manual',
        message: result.error.issues[0]?.message
      });
    }

    return isValid;
  }, [form, schema]);

  const handleSubmit = useCallback((): boolean => {
    const isValid = validate();

    if (!isValid) {
      return false;
    }

    return props.paymentDialog.handlePayWithBackgroundSync();
  }, [validate, props.paymentDialog]);

  const errorMessage = form.formState.errors.amount?.message;

  const isLoading = props.paymentDialog.isPaymentPending;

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
