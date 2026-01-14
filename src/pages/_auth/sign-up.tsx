import { AuthPageWrapper, InvitationBanner } from '@/components/pages/_auth';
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
      <InvitationBanner
        invitationId={signUp.invitationId}
        organizationName={signUp.invitation?.organizationName}
        email={signUp.invitation?.email}
        isLoading={signUp.isInvitationLoading}
      />
      <FormContent signUp={signUp} />
      <FormFooter invitationId={signUp.invitationId} />
    </AuthPageWrapper>
  );
}
