import { AuthPageWrapper } from '@/components/pages/_auth';
import {
  FormContent,
  FormFooter,
  PageHeader
} from '@/components/pages/_auth/sign-up';
import { useSignUp } from '@/hooks/pages/_auth';

export function SignUpPage() {
  const signUp = useSignUp();

  return (
    <AuthPageWrapper>
      <PageHeader />
      <FormContent signUp={signUp} />
      <FormFooter />
    </AuthPageWrapper>
  );
}
