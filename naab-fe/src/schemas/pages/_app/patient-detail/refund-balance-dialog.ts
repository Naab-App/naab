import type { TFunction } from 'i18next';
import z from 'zod';

function parseAmount(value: string): number {
  const trimmed = value.trim();

  return trimmed.length > 0 ? Number(trimmed) : Number.NaN;
}

export function createRefundBalanceFormSchema(
  t: TFunction,
  availableBalance: number
) {
  return z.object({
    amount: z.string().superRefine((value, ctx) => {
      const amount = parseAmount(value);
      if (!Number.isFinite(amount)) {
        ctx.addIssue({
          code: 'custom',
          message: t('patientDetail.refundBalanceDialog.validation.required')
        });

        return;
      }
      if (amount <= 0) {
        ctx.addIssue({
          code: 'custom',
          message: t('patientDetail.refundBalanceDialog.validation.positive')
        });

        return;
      }
      if (amount > availableBalance) {
        ctx.addIssue({
          code: 'custom',
          message: t('patientDetail.refundBalanceDialog.validation.max')
        });
      }
    })
  });
}

export type RefundBalanceDialogFormSchema = z.infer<
  ReturnType<typeof createRefundBalanceFormSchema>
>;

export function parseRefundBalanceAmount(value: string): number {
  return parseAmount(value);
}
