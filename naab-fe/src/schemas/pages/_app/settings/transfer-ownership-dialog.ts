import type { TFunction } from 'i18next';
import z from 'zod';

export function createTransferOwnershipPasswordSchema(t: TFunction) {
  return z.object({
    password: z
      .string({
        message: t('settings.clinic.transferOwnership.passwordRequired')
      })
      .min(1, {
        message: t('settings.clinic.transferOwnership.passwordRequired')
      })
  });
}

export type TransferOwnershipPasswordFormSchema = z.infer<
  ReturnType<typeof createTransferOwnershipPasswordSchema>
>;
