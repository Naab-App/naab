import type { VerifyOtpFormSchema } from '@/schemas/pages/_auth/verify-otp';
import { VERIFICATION_CODE_LENGTH } from '@naab/shared/validation';

export const EMAIL_OTP_LENGTH = VERIFICATION_CODE_LENGTH;
export const FORM_DEFAULT_VALUES: VerifyOtpFormSchema = { code: '' };
