import type { TFunction } from 'i18next';
import z from 'zod';

export function createSignInFormSchema(t: TFunction) {
  return z.object({
    email: z
      .string({ message: t('signIn.validation.emailRequired') })
      .min(1, { message: t('signIn.validation.emailRequired') })
      .email({ message: t('signIn.validation.emailInvalid') }),
    password: z
      .string({ message: t('signIn.validation.passwordRequired') })
      .min(1, { message: t('signIn.validation.passwordRequired') })
  });
}

export type SignInFormSchema = z.infer<
  ReturnType<typeof createSignInFormSchema>
>;
