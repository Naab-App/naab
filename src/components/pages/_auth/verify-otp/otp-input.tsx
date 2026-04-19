import { AuthOtpInput } from '@/components/pages/_auth/auth-otp-input';
import type { VerifyOtpHook } from '@/hooks/pages/_auth/verify-otp';

interface OtpInputProps {
  verifyOtp: VerifyOtpHook;
}

export function OtpInput(props: OtpInputProps) {
  return (
    <AuthOtpInput
      form={props.verifyOtp.form}
      inputRef={props.verifyOtp.inputRef}
      otpLength={props.verifyOtp.otpLength}
      onComplete={props.verifyOtp.onSubmit}
      isSubmitting={props.verifyOtp.isVerifying}
    />
  );
}
