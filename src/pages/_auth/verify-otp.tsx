import { VerifyOtp } from '@/components/pages/_auth/verify-otp';
import { useVerifyOtp } from '@/hooks/pages/_auth';

export function VerifyOtpPage() {
  const verifyOtp = useVerifyOtp();
  return <VerifyOtp verifyOtp={verifyOtp} />;
}
