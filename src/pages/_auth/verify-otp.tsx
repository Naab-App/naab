import { VerifyOtp } from '@/components/pages/_auth/verify-otp/verify-otp';
import { useVerifyOtp } from '@/hooks/pages/_auth/verify-otp';

export function VerifyOtpPage() {
  const verifyOtp = useVerifyOtp();

  if (verifyOtp.isUnsupportedFlowRedirecting) {
    return null;
  }

  return <VerifyOtp verifyOtp={verifyOtp} />;
}
