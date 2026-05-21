import {
  PASSWORD_DIGIT_RE,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  PASSWORD_SPECIAL_SYMBOL_RE
} from '@naab/shared/validation';
import type { TFunction } from 'i18next';
import z from 'zod';

export function createSetNewPasswordFormSchema(t: TFunction) {
  return z
    .object({
      password: z
        .string({ message: t('setNewPassword.validation.passwordRequired') })
        .min(1, { message: t('setNewPassword.validation.passwordRequired') })
        .min(PASSWORD_MIN_LENGTH, {
          message: t('setNewPassword.validation.passwordMin')
        })
        .max(PASSWORD_MAX_LENGTH, {
          message: t('setNewPassword.validation.passwordMax')
        })
        .regex(PASSWORD_DIGIT_RE, {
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
