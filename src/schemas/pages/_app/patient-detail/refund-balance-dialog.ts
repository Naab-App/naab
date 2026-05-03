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
    amount: z
      .string()
      .refine((value) => Number.isFinite(parseAmount(value)), {
        message: t('patientDetail.refundBalanceDialog.validation.required')
      })
      .refine((value) => parseAmount(value) > 0, {
        message: t('patientDetail.refundBalanceDialog.validation.positive')
      })
      .refine((value) => parseAmount(value) <= availableBalance, {
        message: t('patientDetail.refundBalanceDialog.validation.max')
      })
  });
}

export type RefundBalanceDialogFormSchema = z.infer<
  ReturnType<typeof createRefundBalanceFormSchema>
>;

export function parseRefundBalanceAmount(value: string): number {
  return parseAmount(value);
}
