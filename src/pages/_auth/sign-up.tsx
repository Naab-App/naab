import { AuthPageWrapper } from '@/components/pages/_auth/auth-page-wrapper';
import { InvitationBanner } from '@/components/pages/_auth/invitation-banner';
import { FormContent } from '@/components/pages/_auth/sign-up/form-content';
import { FormFooter } from '@/components/pages/_auth/sign-up/form-footer';
import { PageHeader } from '@/components/pages/_auth/sign-up/page-header';
import { useSignUp } from '@/hooks/pages/_auth/sign-up';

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
