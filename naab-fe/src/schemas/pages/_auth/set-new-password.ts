import {
  getPasswordValidationFailure,
  type PasswordValidationFailure
} from '@naab/shared/validation';
import type { TFunction } from 'i18next';
import z from 'zod';

const PASSWORD_FAILURE_MESSAGE_KEYS = {
  too_short: 'setNewPassword.validation.passwordMin',
  too_long: 'setNewPassword.validation.passwordMax',
  missing_number: 'setNewPassword.validation.passwordNumber',
  missing_special_symbol: 'setNewPassword.validation.passwordSpecialSymbol'
} as const satisfies Record<PasswordValidationFailure, string>;

export function createSetNewPasswordFormSchema(t: TFunction) {
  return z
    .object({
      password: z
        .string({ message: t('setNewPassword.validation.passwordRequired') })
        .superRefine((value, ctx) => {
          if (value.trim().length === 0) {
            ctx.addIssue({
              code: 'custom',
              message: t('setNewPassword.validation.passwordRequired')
            });

            return;
          }

          const failure = getPasswordValidationFailure(value);
          if (!failure) {
            return;
          }

          ctx.addIssue({
            code: 'custom',
            message: t(PASSWORD_FAILURE_MESSAGE_KEYS[failure])
          });
        }),
      confirmPassword: z
        .string({
          message: t('setNewPassword.validation.confirmPasswordRequired')
        })
        .refine((value) => value.trim().length > 0, {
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
