import type { TFunction } from 'i18next';
import z from 'zod';

export function parseRefundBalanceAmount(value: string): number {
  const trimmed = value.trim();
  if (!trimmed) {
    return Number.NaN;
  }
  const amount = Number(trimmed);
  return Number.isFinite(amount) ? amount : Number.NaN;
}

function getRefundAmountValidationMessage(
  value: string,
  availableBalance: number,
  messages: {
    required: string;
    positive: string;
    max: string;
  }
): string | undefined {
  const amount = parseRefundBalanceAmount(value);
  if (!Number.isFinite(amount)) {
    return messages.required;
  }
  if (amount <= 0) {
    return messages.positive;
  }
  if (amount > availableBalance) {
    return messages.max;
  }
}

export function createRefundBalanceFormSchema(
  t: TFunction,
  availableBalance: number
) {
  const messages = {
    required: t('patientDetail.refundBalanceDialog.validation.required'),
    positive: t('patientDetail.refundBalanceDialog.validation.positive'),
    max: t('patientDetail.refundBalanceDialog.validation.max')
  };

  return z.object({
    amount: z.string().superRefine((value, ctx) => {
      const message = getRefundAmountValidationMessage(
        value,
        availableBalance,
        messages
      );
      if (message) {
        ctx.addIssue({ code: 'custom', message });
      }
    })
  });
}

export type RefundBalanceDialogFormSchema = z.infer<
  ReturnType<typeof createRefundBalanceFormSchema>
>;
