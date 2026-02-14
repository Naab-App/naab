import { AuthPageWrapper } from '@/components/pages/_auth/auth-page-wrapper';
import { FormContent } from '@/components/pages/_auth/forgot-password/form-content';
import { FormFooter } from '@/components/pages/_auth/forgot-password/form-footer';
import { PageHeader } from '@/components/pages/_auth/forgot-password/page-header';
import type { ForgotPasswordHook } from '@/hooks/pages/_auth/forgot-password';

interface ForgotPasswordProps {
  forgotPassword: ForgotPasswordHook;
}

export function ForgotPassword(props: ForgotPasswordProps) {
  return (
    <AuthPageWrapper>
      <PageHeader />
      <FormContent forgotPassword={props.forgotPassword} />
      <FormFooter />
    </AuthPageWrapper>
  );
}
