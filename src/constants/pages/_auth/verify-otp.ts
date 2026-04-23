import type { VerifyOtpFormSchema } from '@/schemas/pages/_auth/verify-otp';

export const FORM_DEFAULT_VALUES: VerifyOtpFormSchema = {
  code: ''
};

export const TWO_FACTOR_OTP_LENGTH = 6;
export const EMAIL_OTP_LENGTH = 6;
