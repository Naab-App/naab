import { VERIFICATION_CODE_LENGTH } from '@naab/shared/validation';
import type { VerifyOtpFormSchema } from '@/schemas/pages/_auth/verify-otp';

export const EMAIL_OTP_LENGTH = VERIFICATION_CODE_LENGTH;
export const FORM_DEFAULT_VALUES: VerifyOtpFormSchema = { code: '' };
