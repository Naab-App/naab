import type { TFunction } from 'i18next';
import z from 'zod';

export function createPasswordDialogFormSchema(t: TFunction) {
  return z
    .object({
      password: z
        .string({ message: t('settings.password.validation.passwordRequired') })
        .refine((val) => val.trim().length > 0, {
          message: t('settings.password.validation.passwordRequired')
        })
        .min(8, { message: t('settings.password.validation.passwordMin') })
        .max(128, { message: t('settings.password.validation.passwordMax') }),
      confirmPassword: z
        .string({
          message: t('settings.password.validation.confirmPasswordRequired')
        })
        .refine((val) => val.trim().length > 0, {
          message: t('settings.password.validation.confirmPasswordRequired')
        })
    })
    .refine((data) => data.password === data.confirmPassword, {
      message: t('settings.password.validation.passwordsMustMatch'),
      path: ['confirmPassword']
    });
}

export type PasswordDialogFormSchema = z.infer<
  ReturnType<typeof createPasswordDialogFormSchema>
>;
