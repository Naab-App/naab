import {
  PASSWORD_DIGIT_RE,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  PASSWORD_SPECIAL_SYMBOL_RE
} from '@naab/shared/validation';
import type { TFunction } from 'i18next';
import z from 'zod';

export function createPasswordDialogFormSchema(
  t: TFunction,
  hasPassword: boolean
) {
  return z
    .object({
      currentPassword: z.string().optional(),
      password: z
        .string({ message: t('settings.password.validation.passwordRequired') })
        .refine((val) => val.trim().length > 0, {
          message: t('settings.password.validation.passwordRequired')
        })
        .min(PASSWORD_MIN_LENGTH, {
          message: t('settings.password.validation.passwordMin')
        })
        .max(PASSWORD_MAX_LENGTH, {
          message: t('settings.password.validation.passwordMax')
        })
        .regex(PASSWORD_DIGIT_RE, {
          message: t('settings.password.validation.passwordNumber')
        })
        .regex(PASSWORD_SPECIAL_SYMBOL_RE, {
          message: t('settings.password.validation.passwordSpecialSymbol')
        }),
      confirmPassword: z
        .string({
          message: t('settings.password.validation.confirmPasswordRequired')
        })
        .refine((val) => val.trim().length > 0, {
          message: t('settings.password.validation.confirmPasswordRequired')
        })
    })
    .superRefine((data, ctx) => {
      const currentPassword = data.currentPassword?.trim() ?? '';
      const password = data.password.trim();

      if (!hasPassword) {
        return;
      }

      if (currentPassword.length === 0) {
        ctx.addIssue({
          code: 'custom',
          message: t('settings.password.validation.currentPasswordRequired'),
          path: ['currentPassword']
        });
      }

      if (currentPassword.length > 0 && password === currentPassword) {
        ctx.addIssue({
          code: 'custom',
          message: t('settings.password.validation.passwordMustBeNew'),
          path: ['password']
        });
      }
    })
    .refine((data) => data.password === data.confirmPassword, {
      message: t('settings.password.validation.passwordsMustMatch'),
      path: ['confirmPassword']
    });
}

export type PasswordDialogFormSchema = z.infer<
  ReturnType<typeof createPasswordDialogFormSchema>
>;
