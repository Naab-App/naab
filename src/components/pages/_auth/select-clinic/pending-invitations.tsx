import { CheckIcon, EnvelopeSimpleIcon, XIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@/components/ui/tooltip';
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
    <div className="flex items-center justify-between bg-background-surface/50 rounded-2xl px-5 border py-4 w-full">
      <div className="flex items-center gap-x-3">
        <div className="flex size-11 rounded-full bg-background-elevated full-center">
          <EnvelopeSimpleIcon
            className="size-6 text-text-secondary"
            weight="regular"
          />
        </div>
        <div className="flex flex-col gap-y-1">
          <p className="text-text-primary text-sm font-medium">
            {invitation.organizationName}
          </p>
          <p className="text-text-secondary text-xs capitalize">
            {t('selectClinic.invitations.roleLabel', { role: invitation.role })}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-x-1">
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="ghost"
                size="equal"
                onClick={() => props.onReject(invitation.id)}
                disabled={isDisabled}
                loading={props.isRejecting}
                className="size-9 text-text-secondary hover:text-destructive"
              />
            }
          >
            <XIcon className="size-5" weight="bold" />
          </TooltipTrigger>
          <TooltipContent>
            {t('selectClinic.invitations.decline')}
          </TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="ghost"
                size="equal"
                onClick={() => props.onAccept(invitation.id)}
                disabled={isDisabled}
                loading={props.isAccepting}
                className="size-9 text-text-secondary hover:text-primary"
              />
            }
          >
            <CheckIcon className="size-5" weight="bold" />
          </TooltipTrigger>
          <TooltipContent>
            {t('selectClinic.invitations.accept')}
          </TooltipContent>
        </Tooltip>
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
        <div className="flex flex-col gap-y-3">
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
