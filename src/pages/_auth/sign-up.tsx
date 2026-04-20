import { AuthPageWrapper } from '@/components/pages/_auth/auth-page-wrapper';
import { FormContent } from '@/components/pages/_auth/sign-up/form-content';
import { FormFooter } from '@/components/pages/_auth/sign-up/form-footer';
import { PageHeader } from '@/components/pages/_auth/sign-up/page-header';
import { useSignUp } from '@/hooks/pages/_auth/sign-up';

export function SignUpPage() {
  const signUp = useSignUp();

  return (
    <AuthPageWrapper>
      {' '}
      <PageHeader /> <FormContent signUp={signUp} /> <FormFooter />{' '}
    </AuthPageWrapper>
  );
}
