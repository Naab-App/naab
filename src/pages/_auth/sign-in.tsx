import { AuthPageWrapper, InvitationBanner } from '@/components/pages/_auth';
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
      <InvitationBanner invitationId={signIn.invitationId} />
      <FormContent signIn={signIn} />
      <FormFooter invitationId={signIn.invitationId} />
    </AuthPageWrapper>
  );
}
