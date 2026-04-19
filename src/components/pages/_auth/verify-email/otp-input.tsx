import { AuthOtpInput } from '@/components/pages/_auth/auth-otp-input';
import type { VerifyEmailHook } from '@/hooks/pages/_auth/verify-email';

interface OtpInputProps {
  verifyEmail: VerifyEmailHook;
}

export function OtpInput(props: OtpInputProps) {
  return (
    <AuthOtpInput
      form={props.verifyEmail.form}
      inputRef={props.verifyEmail.inputRef}
      otpLength={props.verifyEmail.otpLength}
      onComplete={props.verifyEmail.onSubmit}
      isSubmitting={props.verifyEmail.isVerifying}
    />
  );
}
