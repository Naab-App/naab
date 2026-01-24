import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import type { AcceptInvitationHook } from '@/hooks/pages/_auth/accept-invitation';

interface InvitationActionsProps {
  acceptInvitation: AcceptInvitationHook;
}

export function InvitationActions(props: InvitationActionsProps) {
  const { t } = useTranslation();
  const { acceptInvitation } = props;

  if (!acceptInvitation.isAuthenticated) {
    return (
      <div className="flex flex-col gap-y-3">
        <p className="text-center text-sm text-text-secondary">
          {t('acceptInvitation.signInRequired')}
        </p>
        <div className="flex gap-x-3">
          <Button
            variant="outline"
            className="flex-1"
            onClick={acceptInvitation.handleSignUp}
          >
            {t('acceptInvitation.signUp')}
          </Button>
          <Button
            variant="primary"
            className="flex-1"
            onClick={acceptInvitation.handleSignIn}
          >
            {t('acceptInvitation.signIn')}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex gap-x-3">
      <Button
        variant="outline"
        className="flex-1"
        onClick={acceptInvitation.handleReject}
        disabled={acceptInvitation.isAccepting || acceptInvitation.isRejecting}
      >
        {acceptInvitation.isRejecting
          ? t('acceptInvitation.declining')
          : t('acceptInvitation.decline')}
      </Button>
      <Button
        variant="primary"
        className="flex-1"
        onClick={acceptInvitation.handleAccept}
        disabled={acceptInvitation.isAccepting || acceptInvitation.isRejecting}
      >
        {acceptInvitation.isAccepting
          ? t('acceptInvitation.accepting')
          : t('acceptInvitation.accept')}
      </Button>
    </div>
  );
}
