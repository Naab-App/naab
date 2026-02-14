import { VerifyEmail } from '@/components/pages/_auth/verify-email/verify-email';
import { useVerifyEmail } from '@/hooks/pages/_auth/verify-email';

export function VerifyEmailPage() {
  const verifyEmail = useVerifyEmail();

  return <VerifyEmail verifyEmail={verifyEmail} />;
}
