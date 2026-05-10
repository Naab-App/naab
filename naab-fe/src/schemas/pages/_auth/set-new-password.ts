import type { TFunction } from 'i18next';
import z from 'zod';
import { PASSWORD_SPECIAL_SYMBOL_RE } from '@/components/common/password-input/password-strength';

export function createSetNewPasswordFormSchema(t: TFunction) {
  return z
    .object({
      password: z
        .string({ message: t('setNewPassword.validation.passwordRequired') })
        .min(1, { message: t('setNewPassword.validation.passwordRequired') })
        .min(8, { message: t('setNewPassword.validation.passwordMin') })
        .max(128, { message: t('setNewPassword.validation.passwordMax') })
        .regex(/\d/, {
          message: t('setNewPassword.validation.passwordNumber')
        })
        .regex(PASSWORD_SPECIAL_SYMBOL_RE, {
          message: t('setNewPassword.validation.passwordSpecialSymbol')
        }),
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
