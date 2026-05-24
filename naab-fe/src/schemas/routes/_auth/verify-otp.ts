import type { OtpResendFlow } from '@/@types/common/lib/otp-resend-cooldown';
import {
  createSearchValidator,
  optionalEmailSearchParam,
  optionalEnumSearchParam,
  withDefaultSearchParam
} from '@/schemas/common/search-params';

export const VERIFY_OTP_SEARCH_TYPE_VALUES = [
  'email-verification',
  'reset-password'
] as const satisfies readonly OtpResendFlow[];

export type VerifyOtpSearchType =
  (typeof VERIFY_OTP_SEARCH_TYPE_VALUES)[number];

const VERIFY_OTP_SEARCH_TYPE_DEFAULT: VerifyOtpSearchType =
  'email-verification';

export const verifyOtpSearchSchema = createSearchValidator({
  email: optionalEmailSearchParam,
  type: withDefaultSearchParam(
    optionalEnumSearchParam(VERIFY_OTP_SEARCH_TYPE_VALUES),
    VERIFY_OTP_SEARCH_TYPE_DEFAULT
  )
});

export type VerifyOtpSearch = ReturnType<typeof verifyOtpSearchSchema>;
