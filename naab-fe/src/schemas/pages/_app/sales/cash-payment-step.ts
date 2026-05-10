import type { TFunction } from 'i18next';
import z from 'zod';
import { CASH_PAYMENT_MAX_AMOUNT } from '@/constants/pages/_app/sales';

export function createCashPaymentSchema(t: TFunction) {
  return z.object({
    amount: z
      .number()
      .gt(0, {
        message: t('sales.paymentDialog.cashStep.amountMustBeGreaterThanZero')
      })
      .max(CASH_PAYMENT_MAX_AMOUNT, {
        message: t('common.validation.numberExceededMax')
      })
  });
}

export type CashPaymentFormSchema = z.infer<
  ReturnType<typeof createCashPaymentSchema>
>;

export { CASH_PAYMENT_MAX_AMOUNT } from '@/constants/pages/_app/sales';
