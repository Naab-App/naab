import { useCallback, useLayoutEffect, useMemo } from 'react';
import { CASH_PAYMENT_MAX_AMOUNT } from '@/constants/pages/_app/sales';
import type { CashPaymentFormSchema } from '@/schemas/pages/_app/sales/cash-payment-step';
import { createCashPaymentSchema } from '@/schemas/pages/_app/sales/cash-payment-step';
import { zodResolver } from '@hookform/resolvers/zod';
import { useAppForm } from '@/hooks/common/app-form';
import type { UsePaymentDialogHook } from '@/hooks/pages/_app/sales/payment-dialog';
import { parseNumeric } from '@/utils/common/currency';
import { useTranslation } from 'react-i18next';

interface CashPaymentStepPropsHook {
  paymentDialog: UsePaymentDialogHook;
}

export function useCashPaymentStep(props: CashPaymentStepPropsHook) {
  const { t } = useTranslation();

  const schema = useMemo(() => createCashPaymentSchema(t), [t]);
  const cashAmount = props.paymentDialog.cashAmount;

  const form = useAppForm<CashPaymentFormSchema>({
    defaultValues: {
      amount: parseNumeric(cashAmount)
    },
    resolver: zodResolver(schema),
    mode: 'onSubmit',
    reValidateMode: 'onSubmit'
  });

  useLayoutEffect(() => {
    form.setValue('amount', parseNumeric(cashAmount), { shouldValidate: false });
  }, [cashAmount, form]);

  const handleAmountChange = useCallback(
    (value: string) => {
      const numericValue = parseNumeric(value);
      form.setValue('amount', numericValue);
      props.paymentDialog.setCashAmount(value);

      if (numericValue > 0) {
        form.clearErrors('amount');
      }
    },
    [form, props.paymentDialog]
  );

  const validate = useCallback((): boolean => {
    const result = schema.safeParse({ amount: form.getValues('amount') });
    if (result.success) {
      form.clearErrors('amount');

      return true;
    }

    form.setError('amount', {
      type: 'manual',
      message: result.error.issues[0]?.message
    });

    return false;
  }, [form, schema]);

  const amountError = form.formState.errors.amount;

  return {
    form,
    hasError: Boolean(amountError),
    handleAmountChange,
    validate,
    maxAmount: CASH_PAYMENT_MAX_AMOUNT,
    isLoading: props.paymentDialog.isPaymentPending
  };
}
