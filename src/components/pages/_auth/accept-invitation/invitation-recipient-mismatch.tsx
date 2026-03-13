import { WarningCircleIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import type { AcceptInvitationHook } from '@/hooks/pages/_auth/accept-invitation';

interface InvitationRecipientMismatchProps {
  acceptInvitation: AcceptInvitationHook;
}

export function InvitationRecipientMismatch(
  props: InvitationRecipientMismatchProps
) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col items-center text-center gap-y-6">
      <div className="flex size-16 items-center justify-center rounded-full bg-warning/10">
        <WarningCircleIcon className="size-8 text-warning" weight="duotone" />
      </div>
      <div className="flex flex-col gap-y-2">
        <h1 className="text-2xl font-semibold text-text-primary">
          {t('acceptInvitation.mismatch.title')}
        </h1>
        <p className="text-sm text-text-secondary">
          {props.acceptInvitation.isAuthenticated
            ? t('acceptInvitation.mismatch.descriptionAuthenticated')
            : t('acceptInvitation.mismatch.descriptionUnauthenticated')}
        </p>
        {props.acceptInvitation.isAuthenticated &&
          props.acceptInvitation.currentUserEmail && (
            <p className="text-sm text-text-tertiary">
              {t('acceptInvitation.mismatch.currentAccount', {
                email: props.acceptInvitation.currentUserEmail
              })}
            </p>
          )}
      </div>
      {props.acceptInvitation.isAuthenticated ? (
        <div className="flex w-full gap-x-3">
          <Button
            variant="outline"
            layout="grow"
            disabled={props.acceptInvitation.isSigningOut}
            onClick={props.acceptInvitation.handleContinueWithCurrentAccount}
          >
            {t('acceptInvitation.mismatch.continueCurrentAccount')}
          </Button>
          <Button
            variant="primary"
            layout="grow"
            loading={props.acceptInvitation.isSigningOut}
            disabled={props.acceptInvitation.isSigningOut}
            onClick={() => {
              void props.acceptInvitation.handleSignOutToSwitchAccount();
            }}
          >
            {t('acceptInvitation.mismatch.signOutAndSignIn')}
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-y-3 w-full">
          <p className="text-center text-sm text-text-secondary">
            {t('acceptInvitation.mismatch.signInRequired')}
          </p>
          <div className="flex gap-x-3">
            <Button
              variant="outline"
              layout="grow"
              onClick={props.acceptInvitation.handleSignUp}
            >
              {t('acceptInvitation.signUp')}
            </Button>
            <Button
              variant="primary"
              layout="grow"
              onClick={props.acceptInvitation.handleSignIn}
            >
              {t('acceptInvitation.signIn')}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
