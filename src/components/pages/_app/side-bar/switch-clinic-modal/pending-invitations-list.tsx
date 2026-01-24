import {
  CheckIcon,
  EnvelopeSimpleIcon,
  SpinnerIcon,
  StethoscopeIcon,
  XIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@/components/ui/tooltip';
import type { SwitchClinicModalHook } from '@/hooks/pages/_app/side-bar/switch-clinic-modal';

interface PendingInvitationsListProps {
  switchClinicModal: SwitchClinicModalHook;
}

interface InvitationCardProps {
  id: string;
  organizationName: string;
  inviterEmail: string;
  role: string;
  isAccepting: boolean;
  isRejecting: boolean;
  onAccept: (id: string) => void;
  onReject: (id: string) => void;
}

function InvitationCard(props: InvitationCardProps) {
  const { t } = useTranslation();
  const isDisabled = props.isAccepting || props.isRejecting;
  return (
    <div className="flex items-center justify-between bg-background-surface/50 rounded-2xl px-5 border py-4 w-full">
      <div className="flex items-center gap-x-3">
        <div className="flex size-11 rounded-full bg-purple-bg full-center">
          <StethoscopeIcon className="size-6 text-purple" weight="regular" />
        </div>
        <div className="flex flex-col gap-y-1">
          <p className="text-text-primary text-sm font-medium">
            {props.organizationName}
          </p>
          <p className="text-text-secondary text-xs">
            {t('switchClinic.invitations.invitedBy', {
              email: props.inviterEmail
            })}
          </p>
          {props.role === 'owner' && (
            <span className="text-xs text-purple bg-purple-bg px-2 py-0.5 rounded-full w-fit">
              {t('switchClinic.invitations.ownerTransfer')}
            </span>
          )}
        </div>
      </div>
      <div className="flex items-center gap-x-2">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              size="icon"
              variant="ghost"
              className="size-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
              onClick={() => props.onReject(props.id)}
              disabled={isDisabled}
            >
              {props.isRejecting ? (
                <SpinnerIcon className="size-4 animate-spin" />
              ) : (
                <XIcon className="size-4" weight="bold" />
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            {t('switchClinic.invitations.rejectButton')}
          </TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              size="icon"
              className="size-8 bg-purple hover:bg-purple-hover text-purple-foreground"
              onClick={() => props.onAccept(props.id)}
              disabled={isDisabled}
            >
              {props.isAccepting ? (
                <SpinnerIcon className="size-4 animate-spin" />
              ) : (
                <CheckIcon className="size-4" weight="bold" />
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            {t('switchClinic.invitations.acceptButton')}
          </TooltipContent>
        </Tooltip>
      </div>
    </div>
  );
}

export function PendingInvitationsList(props: PendingInvitationsListProps) {
  const { t } = useTranslation();
  if (props.switchClinicModal.isLoadingInvitations) {
    return (
      <Empty className="border-0 p-0 py-4">
        <EmptyHeader>
          <EmptyMedia variant="icon" className="mx-auto">
            <SpinnerIcon className="size-5 animate-spin" />
          </EmptyMedia>
          <EmptyTitle>{t('commandPalette.loading')}</EmptyTitle>
        </EmptyHeader>
      </Empty>
    );
  }
  if (props.switchClinicModal.pendingInvitations.length === 0) {
    return null;
  }
  return (
    <div className="px-6">
      <div className="flex items-center gap-x-2 mb-3">
        <EnvelopeSimpleIcon className="size-4 text-purple" weight="duotone" />
        <p className="text-sm font-medium text-text-secondary">
          {t('switchClinic.invitations.sectionTitle')}
        </p>
      </div>
      <ScrollArea className="max-h-[200px]">
        <div className="flex flex-col gap-y-3">
          {props.switchClinicModal.pendingInvitations.map((invitation) => (
            <InvitationCard
              key={invitation.id}
              id={invitation.id}
              organizationName={invitation.organizationName}
              inviterEmail={invitation.inviterEmail}
              role={invitation.role}
              isAccepting={props.switchClinicModal.acceptingInvitationId === invitation.id}
              isRejecting={props.switchClinicModal.rejectingInvitationId === invitation.id}
              onAccept={props.switchClinicModal.handleAcceptInvitation}
              onReject={props.switchClinicModal.handleRejectInvitation}
            />
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}
