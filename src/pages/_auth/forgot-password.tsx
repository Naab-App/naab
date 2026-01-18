import { ForgotPassword } from '@/components/pages/_auth/forgot-password';
import { useForgotPassword } from '@/hooks/pages/_auth';

export function ForgotPasswordPage() {
  const forgotPassword = useForgotPassword();
  return <ForgotPassword forgotPassword={forgotPassword} />;
}
