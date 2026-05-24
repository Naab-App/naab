import type { TFunction } from 'i18next';
import { VERIFICATION_CODE_LENGTH } from '@naab/shared/validation';
import z from 'zod';

const VERIFICATION_CODE_DIGITS_RE = /^[0-9]+$/;

export function createVerifyOtpFormSchema(t: TFunction) {
  return z.object({
    code: z
      .string({ message: t('verifyOtp.validation.codeRequired') })
      .trim()
      .length(VERIFICATION_CODE_LENGTH, {
        message: t('verifyOtp.validation.codeLength')
      })
      .regex(VERIFICATION_CODE_DIGITS_RE, {
        message: t('verifyOtp.validation.codeNumeric')
      })
  });
}

export type VerifyOtpFormSchema = z.infer<
  ReturnType<typeof createVerifyOtpFormSchema>
>;
