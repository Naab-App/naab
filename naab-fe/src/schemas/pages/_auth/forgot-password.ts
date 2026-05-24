import type { TFunction } from 'i18next';
import z from 'zod';

export function createForgotPasswordFormSchema(t: TFunction) {
  return z.object({
    email: z
      .string()
      .trim()
      .min(1, { message: t('forgotPassword.validation.emailRequired') })
      .pipe(z.email({ message: t('forgotPassword.validation.emailInvalid') }))
  });
}

export type ForgotPasswordFormSchema = z.infer<
  ReturnType<typeof createForgotPasswordFormSchema>
>;
