import {
  PASSWORD_DIGIT_RE,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  PASSWORD_SPECIAL_SYMBOL_RE
} from '@naab/shared/validation';
import type { TFunction } from 'i18next';
import z from 'zod';

export function createSignUpFormSchema(t: TFunction) {
  return z.object({
    firstName: z
      .string({ message: t('signUp.validation.firstNameRequired') })
      .trim()
      .min(1, { message: t('signUp.validation.firstNameRequired') })
      .min(2, { message: t('signUp.validation.firstNameMin') })
      .max(50, { message: t('signUp.validation.firstNameMax') }),
    lastName: z
      .string({ message: t('signUp.validation.lastNameRequired') })
      .trim()
      .min(1, { message: t('signUp.validation.lastNameRequired') })
      .min(2, { message: t('signUp.validation.lastNameMin') })
      .max(50, { message: t('signUp.validation.lastNameMax') }),
    email: z
      .string({ message: t('signUp.validation.emailRequired') })
      .trim()
      .min(1, { message: t('signUp.validation.emailRequired') })
      .email({ message: t('signUp.validation.emailInvalid') })
      .max(255, { message: t('signUp.validation.emailMax') }),
    password: z
      .string({ message: t('signUp.validation.passwordRequired') })
      .min(1, { message: t('signUp.validation.passwordRequired') })
      .min(PASSWORD_MIN_LENGTH, { message: t('signUp.validation.passwordMin') })
      .max(PASSWORD_MAX_LENGTH, { message: t('signUp.validation.passwordMax') })
      .regex(PASSWORD_DIGIT_RE, {
        message: t('signUp.validation.passwordNumber')
      })
      .regex(PASSWORD_SPECIAL_SYMBOL_RE, {
        message: t('signUp.validation.passwordSpecialSymbol')
      })
  });
}

export type SignUpFormSchema = z.infer<
  ReturnType<typeof createSignUpFormSchema>
>;
