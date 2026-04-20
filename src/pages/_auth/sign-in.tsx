import { AuthPageWrapper } from '@/components/pages/_auth/auth-page-wrapper';
import { FormContent } from '@/components/pages/_auth/sign-in/form-content';
import { FormFooter } from '@/components/pages/_auth/sign-in/form-footer';
import { PageHeader } from '@/components/pages/_auth/sign-in/page-header';
import { useSignIn } from '@/hooks/pages/_auth/sign-in';

export function SignInPage() {
  const signIn = useSignIn();

  return (
    <AuthPageWrapper>
      {' '}
      <PageHeader /> <FormContent signIn={signIn} /> <FormFooter />{' '}
    </AuthPageWrapper>
  );
}
