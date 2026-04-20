import { AuthPageWrapper } from '@/components/pages/_auth/auth-page-wrapper';
import { FormContent } from '@/components/pages/_auth/forgot-password/form-content';
import { FormFooter } from '@/components/pages/_auth/forgot-password/form-footer';
import { PageHeader } from '@/components/pages/_auth/forgot-password/page-header';
import { useForgotPassword } from '@/hooks/pages/_auth/forgot-password';

export function ForgotPasswordPage() {
  const forgotPassword = useForgotPassword();

  return (
    <AuthPageWrapper>
      {' '}
      <PageHeader /> <FormContent forgotPassword={forgotPassword} />{' '}
      <FormFooter />{' '}
    </AuthPageWrapper>
  );
}
