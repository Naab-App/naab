import { VerifyEmail } from '@/components/pages/_auth/verify-email';
import { useVerifyEmail } from '@/hooks/pages/_auth';

export function VerifyEmailPage() {
  const verifyEmail = useVerifyEmail();

  return <VerifyEmail verifyEmail={verifyEmail} />;
}
