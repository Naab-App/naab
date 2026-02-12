import {
  Buildings,
  CheckIcon,
  SpinnerIcon,
  XIcon
} from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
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
import type {
  ModalUnifiedListItem,
  SwitchClinicModalHook
} from '@/hooks/pages/_app/side-bar/switch-clinic-modal';
import { cn } from '@/utils/common';

interface ClinicListProps {
  switchClinicModal: SwitchClinicModalHook;
}

interface ClinicCardProps {
  id: string;
  name: string;
  logo: string | null;
  ownerName: string | null;
  isSelected: boolean;
  isActive: boolean;
  onSelect: (id: string) => void;
}

interface InvitationCardProps {
  item: ModalUnifiedListItem;
  isAccepting: boolean;
  isRejecting: boolean;
  isLeaving: boolean;
  onAccept: (id: string) => void;
  onReject: (id: string) => void;
  onExitComplete: () => void;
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
        <Avatar className="size-11">
          {props.logo && (
            <AvatarImage src={props.logo} alt={props.name} />
          )}
          <AvatarFallback className="bg-background-elevated">
            <Buildings
              className="size-6 text-text-secondary"
              weight="regular"
            />
          </AvatarFallback>
        </Avatar>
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
    <AnimatePresence onExitComplete={props.onExitComplete}>
      {!props.isLeaving && (
        <motion.div
          initial={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0, marginBottom: 0 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          className="flex items-center justify-between bg-background-surface/50 rounded-2xl px-5 border py-4 w-full overflow-hidden"
        >
          <div className="flex items-center gap-x-3">
            <Avatar className="size-11">
              <AvatarFallback className="bg-purple-bg">
                <Buildings
                  className="size-6 text-purple"
                  weight="regular"
                />
              </AvatarFallback>
            </Avatar>
            <div className="flex flex-col gap-y-1">
              <div className="flex items-center gap-x-2">
                <p className="text-text-primary text-sm font-medium">
                  {props.item.name}
                </p>
                <Badge variant="purple">{t('switchClinic.pendingTag')}</Badge>
              </div>
              <p className="text-text-secondary text-xs">
                {t('switchClinic.invitations.invitedBy', {
                  email: props.item.inviterEmail
                })}
              </p>
              {props.item.role === 'owner' && (
                <Badge variant="purple">
                  {t('switchClinic.invitations.ownerTransfer')}
                </Badge>
              )}
            </div>
          </div>
          <div className="flex items-center gap-x-2">
            <Tooltip>
              <TooltipTrigger>
                <Button
                  size="equal"
                  variant="ghost"
                  className="size-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                  onClick={() => props.onReject(props.item.id)}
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
              <TooltipTrigger>
                <Button
                  size="equal"
                  className="size-8 bg-purple hover:bg-purple-hover text-purple-foreground"
                  onClick={() => props.onAccept(props.item.id)}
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
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function ClinicList(props: ClinicListProps) {
  const { t } = useTranslation();
  const { switchClinicModal } = props;

  const isEmpty = switchClinicModal.unifiedList.length === 0;

  if (isEmpty) {
    return (
      <div className="px-6">
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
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
        {switchClinicModal.unifiedList.map((item) => {
          if (item.type === 'invitation') {
            return (
              <InvitationCard
                key={`invitation-${item.id}`}
                item={item}
                isAccepting={
                  switchClinicModal.acceptingInvitationId === item.id
                }
                isRejecting={
                  switchClinicModal.rejectingInvitationId === item.id
                }
                isLeaving={switchClinicModal.leavingIds.has(item.id)}
                onAccept={switchClinicModal.handleAcceptInvitation}
                onReject={switchClinicModal.handleRejectInvitation}
                onExitComplete={() =>
                  switchClinicModal.handleRemoveFromLeaving(item.id)
                }
              />
            );
          }
          return (
            <ClinicCard
              key={item.id}
              id={item.id}
              name={item.name}
              logo={item.logo}
              ownerName={item.ownerName}
              isSelected={switchClinicModal.selectedClinicId === item.id}
              isActive={switchClinicModal.activeClinicId === item.id}
              onSelect={switchClinicModal.handleSelect}
            />
          );
        })}
      </div>
    </ScrollArea>
  );
}
