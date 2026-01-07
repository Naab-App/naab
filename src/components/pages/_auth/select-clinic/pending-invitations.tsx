import {
  CheckIcon,
  EnvelopeSimpleIcon,
  XIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { SelectClinicHook } from '@/hooks/pages/_auth/select-clinic';

interface PendingInvitationsProps {
  selectClinic: SelectClinicHook;
}

interface InvitationCardProps {
  invitation: {
    id: string;
    organizationName: string;
    inviterId: string;
    role: string;
    expiresAt: string;
  };
  onAccept: (id: string) => void;
  onReject: (id: string) => void;
  isAccepting: boolean;
  isRejecting: boolean;
}

function InvitationCard(props: InvitationCardProps) {
  const { t } = useTranslation();
  const { invitation } = props;
  const isDisabled = props.isAccepting || props.isRejecting;

  return (
    <div className="flex flex-col gap-y-3 rounded-2xl border border-primary/20 bg-primary/5 px-4 py-3">
      <div className="flex items-center gap-x-3">
        <div className="flex size-10 items-center justify-center rounded-full bg-primary/10">
          <EnvelopeSimpleIcon
            className="size-5 text-primary"
            weight="duotone"
          />
        </div>
        <div className="flex flex-col gap-y-0.5">
          <p className="text-sm font-medium text-text-primary">
            {invitation.organizationName}
          </p>
          <p className="text-xs text-text-secondary capitalize">
            {t('selectClinic.invitations.roleLabel', { role: invitation.role })}
          </p>
        </div>
      </div>
      <div className="flex gap-x-2">
        <Button
          variant="outline"
          size="sm"
          className="flex-1"
          onClick={() => props.onReject(invitation.id)}
          disabled={isDisabled}
          prefixIcon={XIcon}
        >
          {props.isRejecting
            ? t('selectClinic.invitations.declining')
            : t('selectClinic.invitations.decline')}
        </Button>
        <Button
          variant="primary"
          size="sm"
          className="flex-1"
          onClick={() => props.onAccept(invitation.id)}
          disabled={isDisabled}
          prefixIcon={CheckIcon}
        >
          {props.isAccepting
            ? t('selectClinic.invitations.accepting')
            : t('selectClinic.invitations.accept')}
        </Button>
      </div>
    </div>
  );
}

export function PendingInvitations(props: PendingInvitationsProps) {
  const { t } = useTranslation();
  const { selectClinic } = props;

  if (
    selectClinic.isLoadingInvitations ||
    selectClinic.pendingInvitations.length === 0
  ) {
    return null;
  }

  return (
    <div className="flex flex-col gap-y-3">
      <h3 className="text-sm font-medium text-text-primary">
        {t('selectClinic.invitations.title')}
      </h3>
      <ScrollArea className="max-h-[200px]">
        <div className="flex flex-col gap-y-2">
          {selectClinic.pendingInvitations.map((invitation) => (
            <InvitationCard
              key={invitation.id}
              invitation={invitation}
              onAccept={selectClinic.handleAcceptInvitation}
              onReject={selectClinic.handleRejectInvitation}
              isAccepting={selectClinic.acceptingId === invitation.id}
              isRejecting={selectClinic.rejectingId === invitation.id}
            />
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}
