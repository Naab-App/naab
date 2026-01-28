import {
  BuildingsIcon,
  EnvelopeSimpleIcon,
  UserIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import type { AcceptInvitationHook } from '@/hooks/pages/_auth/accept-invitation';

interface InvitationCardProps {
  acceptInvitation: AcceptInvitationHook;
}

export function InvitationCard(props: InvitationCardProps) {
  const { t } = useTranslation();
  const { invitation } = props.acceptInvitation;

  if (!invitation) {
    return null;
  }

  return (
    <div className="flex flex-col items-center text-center gap-y-6">
      <div className="flex size-16 items-center justify-center rounded-full bg-primary/10">
        <EnvelopeSimpleIcon className="size-8 text-primary" weight="duotone" />
      </div>
      <div className="flex flex-col gap-y-2">
        <h1 className="text-2xl font-semibold text-text-primary">
          {t('acceptInvitation.title')}
        </h1>
        <p className="text-sm text-text-secondary">
          {t('acceptInvitation.description')}
        </p>
      </div>
      <div className="w-full rounded-xl border border-border bg-background-surface/50 p-5">
        <div className="flex flex-col gap-y-4">
          <div className="flex items-center gap-x-3">
            <div className="flex size-10 items-center justify-center rounded-full bg-background-elevated">
              <BuildingsIcon
                className="size-5 text-text-secondary"
                weight="regular"
              />
            </div>
            <div className="flex flex-col items-start">
              <span className="text-xs text-text-tertiary">
                {t('acceptInvitation.clinic')}
              </span>
              <span className="font-medium text-text-primary">
                {invitation.organizationName}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-x-3">
            <div className="flex size-10 items-center justify-center rounded-full bg-background-elevated">
              <UserIcon
                className="size-5 text-text-secondary"
                weight="regular"
              />
            </div>
            <div className="flex flex-col items-start">
              <span className="text-xs text-text-tertiary">
                {t('acceptInvitation.invitedBy')}
              </span>
              <span className="font-medium text-text-primary">
                {invitation.inviterEmail}
              </span>
            </div>
          </div>
          <div className="flex items-center justify-between rounded-lg bg-background-elevated px-4 py-2.5">
            <span className="text-sm text-text-secondary">
              {t('acceptInvitation.role')}
            </span>
            <span className="text-sm font-medium text-text-primary">
              {t(`staff.roles.${invitation.role}`)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
