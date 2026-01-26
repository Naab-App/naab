import type { TFunction } from 'i18next';
import z from 'zod';

export const OTP_LENGTH = 5;

export function createVerifyEmailFormSchema(t: TFunction) {
  return z.object({
    code: z
      .string({ message: t('verifyEmail.validation.codeRequired') })
      .length(OTP_LENGTH, {
        message: t('verifyEmail.validation.codeLength')
      })
      .regex(/^[0-9]+$/, {
        message: t('verifyEmail.validation.codeNumeric')
      })
  });
}

export type VerifyEmailFormSchema = z.infer<
  ReturnType<typeof createVerifyEmailFormSchema>
>;
