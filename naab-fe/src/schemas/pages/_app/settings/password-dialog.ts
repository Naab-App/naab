import {
  PASSWORD_DIGIT_RE,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  PASSWORD_SPECIAL_SYMBOL_RE
} from '@naab/shared/validation';
import type { TFunction } from 'i18next';
import z from 'zod';

function createPasswordField(t: TFunction) {
  return z
    .string({ message: t('settings.password.validation.passwordRequired') })
    .min(1, { message: t('settings.password.validation.passwordRequired') })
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
    });
}

function createConfirmPasswordField(t: TFunction) {
  return z
    .string({
      message: t('settings.password.validation.confirmPasswordRequired')
    })
    .min(1, {
      message: t('settings.password.validation.confirmPasswordRequired')
    });
}

function withMatchingPasswords<
  T extends { password: string; confirmPassword: string }
>(schema: z.ZodType<T>, t: TFunction) {
  return schema.refine((data) => data.password === data.confirmPassword, {
    message: t('settings.password.validation.passwordsMustMatch'),
    path: ['confirmPassword']
  });
}

export function createPasswordDialogFormSchema(
  t: TFunction,
  hasPassword: boolean
) {
  const passwordFields = {
    password: createPasswordField(t),
    confirmPassword: createConfirmPasswordField(t)
  };

  if (!hasPassword) {
    return withMatchingPasswords(z.object(passwordFields), t);
  }

  return withMatchingPasswords(
    z
      .object({
        currentPassword: z.string().min(1, {
          message: t('settings.password.validation.currentPasswordRequired')
        }),
        ...passwordFields
      })
      .refine((data) => data.password !== data.currentPassword, {
        message: t('settings.password.validation.passwordMustBeNew'),
        path: ['password']
      }),
    t
  );
}

export type PasswordDialogFormSchema = z.infer<
  ReturnType<typeof createPasswordDialogFormSchema>
>;
