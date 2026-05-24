import {
  PASSWORD_DIGIT_RE,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  PASSWORD_SPECIAL_SYMBOL_RE,
  PERSON_NAME_MAX_LENGTH,
  PERSON_NAME_MIN_LENGTH
} from '@naab/shared/validation';
import type { TFunction } from 'i18next';
import z from 'zod';

function createPersonNameField(t: TFunction, field: 'firstName' | 'lastName') {
  const key = `signUp.validation.${field}`;

  return z
    .string({ message: t(`${key}Required`) })
    .trim()
    .min(1, { message: t(`${key}Required`) })
    .min(PERSON_NAME_MIN_LENGTH, { message: t(`${key}Min`) })
    .max(PERSON_NAME_MAX_LENGTH, { message: t(`${key}Max`) });
}

export function createSignUpFormSchema(t: TFunction) {
  return z.object({
    firstName: createPersonNameField(t, 'firstName'),
    lastName: createPersonNameField(t, 'lastName'),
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
