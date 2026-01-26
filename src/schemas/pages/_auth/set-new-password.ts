import type { TFunction } from 'i18next';
import z from 'zod';

export function createSetNewPasswordFormSchema(t: TFunction) {
  return z
    .object({
      password: z
        .string({ message: t('setNewPassword.validation.passwordRequired') })
        .min(1, { message: t('setNewPassword.validation.passwordRequired') })
        .min(8, { message: t('setNewPassword.validation.passwordMin') })
        .max(128, { message: t('setNewPassword.validation.passwordMax') }),
      confirmPassword: z
        .string({
          message: t('setNewPassword.validation.confirmPasswordRequired')
        })
        .min(1, {
          message: t('setNewPassword.validation.confirmPasswordRequired')
        })
    })
    .refine((data) => data.password === data.confirmPassword, {
      message: t('setNewPassword.validation.passwordsMustMatch'),
      path: ['confirmPassword']
    });
}

export type SetNewPasswordFormSchema = z.infer<
  ReturnType<typeof createSetNewPasswordFormSchema>
>;
