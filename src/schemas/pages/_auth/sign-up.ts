import z from 'zod';

import type { TFunction } from 'i18next';

export function createSignUpFormSchema(t: TFunction) {
  return z.object({
    name: z
      .string({ message: t('signUp.validation.nameRequired') })
      .min(1, { message: t('signUp.validation.nameRequired') })
      .min(2, { message: t('signUp.validation.nameMin') })
      .max(100, { message: t('signUp.validation.nameMax') }),
    email: z
      .string({ message: t('signUp.validation.emailRequired') })
      .min(1, { message: t('signUp.validation.emailRequired') })
      .email({ message: t('signUp.validation.emailInvalid') })
      .max(255, { message: t('signUp.validation.emailMax') }),
    password: z
      .string({ message: t('signUp.validation.passwordRequired') })
      .min(1, { message: t('signUp.validation.passwordRequired') })
      .min(8, { message: t('signUp.validation.passwordMin') })
      .max(128, { message: t('signUp.validation.passwordMax') })
  });
}

export type SignUpFormSchema = z.infer<ReturnType<typeof createSignUpFormSchema>>;
