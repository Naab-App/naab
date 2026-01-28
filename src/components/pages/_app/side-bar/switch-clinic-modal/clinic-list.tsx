import {
  Buildings,
  CheckIcon,
  SpinnerIcon,
  StethoscopeIcon,
  XIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { Badge } from '@/components/ui/badge';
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
import { cn } from '@/utils/common';

interface ClinicListProps {
  switchClinicModal: SwitchClinicModalHook;
}

interface ClinicCardProps {
  id: string;
  name: string;
  ownerName: string | null;
  isSelected: boolean;
  isActive: boolean;
  onSelect: (id: string) => void;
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

function ClinicCard(props: ClinicCardProps) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      onClick={() => props.onSelect(props.id)}
      className={cn(
        'flex items-center outline-none justify-between bg-background-surface/50 rounded-2xl px-5 border py-4 transition-colors duration-150 text-start w-full',
        props.isSelected
          ? 'border-border-dark cursor-default bg-base'
          : 'cursor-pointer hover:bg-background-surface active:bg-background-surface/70 focus-within:bg-background-elevated/80 focus-visible:border-border-dark'
      )}
    >
      <div className="flex items-center gap-x-3">
        <div className="flex size-11 rounded-full bg-background-elevated full-center">
          <StethoscopeIcon
            className="size-6 text-text-secondary"
            weight="regular"
          />
        </div>
        <div className="flex flex-col gap-y-1">
          <p className="text-text-primary text-sm font-medium flex gap-x-1">
            {props.name}
            {props.isActive && (
              <span className="text-xs text-text-tertiary bg-background-elevated px-2 py-0.5 rounded-full">
                {t('switchClinic.modal.currentLabel')}
              </span>
            )}
          </p>
          <p className="text-text-secondary text-xs">
            {props.ownerName
              ? t('switchClinic.clinicOwner', { name: props.ownerName })
              : t('switchClinic.noOwner')}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-x-2">
        {props.isSelected && <CheckIcon weight="regular" className="size-5" />}
      </div>
    </button>
  );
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
          <div className="flex items-center gap-x-2">
            <p className="text-text-primary text-sm font-medium">
              {props.organizationName}
            </p>
            <Badge variant="purple">{t('switchClinic.pendingTag')}</Badge>
          </div>
          <p className="text-text-secondary text-xs">
            {t('switchClinic.invitations.invitedBy', {
              email: props.inviterEmail
            })}
          </p>
          {props.role === 'owner' && (
            <Badge variant="purple">
              {t('switchClinic.invitations.ownerTransfer')}
            </Badge>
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

export function ClinicList(props: ClinicListProps) {
  const { t } = useTranslation();
  const { switchClinicModal } = props;

  const hasInvitations = switchClinicModal.pendingInvitations.length > 0;
  const hasClinics = switchClinicModal.clinics.length > 0;
  const isEmpty = !hasInvitations && !hasClinics;

  if (isEmpty) {
    return (
      <div className="px-6">
        <Empty className="border-0 p-0 py-8">
          <EmptyHeader>
            <EmptyMedia variant="icon" className="mx-auto">
              <Buildings className="size-5" />
            </EmptyMedia>
            <EmptyTitle>{t('createClinic.profileCard.noClinics')}</EmptyTitle>
          </EmptyHeader>
        </Empty>
      </div>
    );
  }

  return (
    <ScrollArea className="max-h-[50dvh] md:max-h-[300px] px-6 overflow-y-auto">
      <div className="flex flex-col gap-y-3">
        {switchClinicModal.pendingInvitations.map((invitation) => (
          <InvitationCard
            key={`invitation-${invitation.id}`}
            id={invitation.id}
            organizationName={invitation.organizationName}
            inviterEmail={invitation.inviterEmail}
            role={invitation.role}
            isAccepting={
              switchClinicModal.acceptingInvitationId === invitation.id
            }
            isRejecting={
              switchClinicModal.rejectingInvitationId === invitation.id
            }
            onAccept={switchClinicModal.handleAcceptInvitation}
            onReject={switchClinicModal.handleRejectInvitation}
          />
        ))}
        {switchClinicModal.clinics.map((clinic) => (
          <ClinicCard
            key={clinic.id}
            id={clinic.id!}
            name={clinic.name}
            ownerName={clinic.ownerName}
            isSelected={switchClinicModal.selectedClinicId === clinic.id}
            isActive={switchClinicModal.activeClinicId === clinic.id}
            onSelect={switchClinicModal.handleSelect}
          />
        ))}
      </div>
    </ScrollArea>
  );
}
