import type { TFunction } from 'i18next';
import z from 'zod';

const MAX_AMOUNT = 99999;

export function createCashPaymentSchema(t: TFunction) {
  return z.object({
    amount: z
      .number()
      .gt(0, {
        message: t('sales.paymentDialog.cashStep.amountMustBeGreaterThanZero')
      })
      .max(MAX_AMOUNT, {
        message: t('sales.paymentDialog.cashStep.amountMax')
      })
  });
}

export type CashPaymentFormSchema = z.infer<
  ReturnType<typeof createCashPaymentSchema>
>;

export const CASH_PAYMENT_MAX_AMOUNT = MAX_AMOUNT;
