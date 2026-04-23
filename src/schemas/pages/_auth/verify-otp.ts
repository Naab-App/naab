import type { TFunction } from 'i18next';
import z from 'zod';

export {
  EMAIL_OTP_LENGTH,
  TWO_FACTOR_OTP_LENGTH
} from '@/constants/pages/_auth/verify-otp';

export function createVerifyOtpFormSchema(t: TFunction, otpLength: number) {
  return z.object({
    code: z
      .string({ message: t('verifyOtp.validation.codeRequired') })
      .trim()
      .length(otpLength, {
        message: t('verifyOtp.validation.codeLength')
      })
      .regex(/^[0-9]+$/, {
        message: t('verifyOtp.validation.codeNumeric')
      })
  });
}

export type VerifyOtpFormSchema = z.infer<
  ReturnType<typeof createVerifyOtpFormSchema>
>;
