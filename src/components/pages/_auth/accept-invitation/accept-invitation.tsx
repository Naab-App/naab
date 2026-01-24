import type { AcceptInvitationHook } from '@/hooks/pages/_auth/accept-invitation';

import { AuthPageWrapper } from '@/components/pages/_auth/auth-page-wrapper';

import { InvitationActions } from './invitation-actions';
import { InvitationCard } from './invitation-card';
import { InvitationExpired } from './invitation-expired';
import { InvitationLoading } from './invitation-loading';
import { InvitationNotFound } from './invitation-not-found';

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
