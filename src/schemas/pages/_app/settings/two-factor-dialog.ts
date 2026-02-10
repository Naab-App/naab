import type { TFunction } from 'i18next';
import z from 'zod';

export function createTwoFactorPasswordFormSchema(t: TFunction) {
  return z.object({
    password: z.string().min(1, {
      message: t('settings.twoFactor.validation.passwordRequired')
    })
  });
}

export type TwoFactorPasswordFormSchema = z.infer<
  ReturnType<typeof createTwoFactorPasswordFormSchema>
>;
