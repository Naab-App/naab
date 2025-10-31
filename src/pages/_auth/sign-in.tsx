import { AuthPageWrapper } from '@/components/pages/_auth';
import {
  FormContent,
  FormFooter,
  PageHeader
} from '@/components/pages/_auth/sign-in';
import { useSignIn } from '@/hooks/pages/_auth';

export function SignInPage() {
  const signIn = useSignIn();

  return (
    <AuthPageWrapper>
      <PageHeader />
      <FormContent signIn={signIn} />
      <FormFooter />
    </AuthPageWrapper>
  );
}
