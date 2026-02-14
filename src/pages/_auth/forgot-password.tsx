import { ForgotPassword } from '@/components/pages/_auth/forgot-password/forgot-password';
import { useForgotPassword } from '@/hooks/pages/_auth/forgot-password';

export function ForgotPasswordPage() {
  const forgotPassword = useForgotPassword();

  return <ForgotPassword forgotPassword={forgotPassword} />;
}
