import { FormContent } from './form-content';
import { FormFooter } from './form-footer';
import { PageHeader } from './page-header';
import { AuthPageWrapper } from '@/components/pages/_auth/auth-page-wrapper';
import type { ForgotPasswordHook } from '@/hooks/pages/_auth';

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
