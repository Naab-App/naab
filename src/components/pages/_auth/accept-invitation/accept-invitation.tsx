import { InvitationActions } from '@/components/pages/_auth/accept-invitation/invitation-actions';
import { InvitationCard } from '@/components/pages/_auth/accept-invitation/invitation-card';
import { InvitationExpired } from '@/components/pages/_auth/accept-invitation/invitation-expired';
import { InvitationLoading } from '@/components/pages/_auth/accept-invitation/invitation-loading';
import { InvitationNotFound } from '@/components/pages/_auth/accept-invitation/invitation-not-found';
import { AuthPageWrapper } from '@/components/pages/_auth/auth-page-wrapper';
import type { AcceptInvitationHook } from '@/hooks/pages/_auth/accept-invitation';

interface AcceptInvitationProps {
  acceptInvitation: AcceptInvitationHook;
}

export function AcceptInvitation(props: AcceptInvitationProps) {
  const { acceptInvitation } = props;

  if (acceptInvitation.isLoading) {
    return (
      <AuthPageWrapper>
        <InvitationLoading />
      </AuthPageWrapper>
    );
  }

  if (acceptInvitation.isNotFound || acceptInvitation.isError) {
    return (
      <AuthPageWrapper>
        <InvitationNotFound />
      </AuthPageWrapper>
    );
  }

  if (acceptInvitation.isExpired) {
    return (
      <AuthPageWrapper>
        <InvitationExpired invitation={acceptInvitation.invitation} />
      </AuthPageWrapper>
    );
  }

  return (
    <AuthPageWrapper>
      <InvitationCard acceptInvitation={acceptInvitation} />
      <InvitationActions acceptInvitation={acceptInvitation} />
    </AuthPageWrapper>
  );
}
