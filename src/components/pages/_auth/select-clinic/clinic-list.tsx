import { Buildings, CheckIcon, XIcon } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';

import { TruncateText } from '@/components/common/truncate-text';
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
  SelectClinicHook,
  UnifiedListItem
} from '@/hooks/pages/_auth/select-clinic';
import { cn } from '@/utils/common';

interface ClinicListProps {
  selectClinic: SelectClinicHook;
}

interface ClinicCardProps {
  id: string;
  name: string;
  logo: string | null;
  ownerName: string | null;
  isSelected: boolean;
  hasAccess: boolean;
  onSelect: (id: string) => void;
}

interface InvitationCardProps {
  item: UnifiedListItem;
  onAccept: (id: string) => void;
  onReject: (id: string) => void;
  isAccepting: boolean;
  isRejecting: boolean;
  isLeaving: boolean;
  onExitComplete: () => void;
}

function ClinicCard(props: ClinicCardProps) {
  const { t } = useTranslation();
  const isDisabled = false;
  return (
    <button
      type="button"
      onClick={() => !isDisabled && props.onSelect(props.id)}
      disabled={isDisabled}
      className={cn(
        'flex items-center outline-none justify-between bg-background-surface/50 rounded-2xl px-5 border py-4 transition-colors duration-150 text-start w-full',
        isDisabled
          ? 'cursor-not-allowed opacity-60'
          : props.isSelected
            ? 'border-border-dark cursor-default bg-base'
            : 'cursor-pointer hover:bg-background-surface active:bg-background-surface/70 focus-within:bg-background-elevated/80 focus-visible:border-border-dark'
      )}
    >
      <div className="flex items-center gap-x-3 min-w-0 flex-1">
        <Avatar className="size-11 shrink-0">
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
        <div className="flex flex-col gap-y-1 min-w-0 flex-1">
          <div className="flex items-center gap-x-2 min-w-0">
            <TruncateText
              as="p"
              className="text-text-primary text-sm font-medium w-full max-w-full"
            >
              {props.name}
            </TruncateText>
          </div>
          <p className="text-text-secondary text-xs">
            {props.ownerName
              ? t('switchClinic.clinicOwner', { name: props.ownerName })
              : t('switchClinic.noOwner')}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-x-2 shrink-0">
        {props.isSelected && props.hasAccess && (
          <CheckIcon weight="regular" className="size-5" />
        )}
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
          <div className="flex items-center gap-x-3 min-w-0 flex-1">
            <Avatar className="size-11 shrink-0">
              <AvatarFallback className="bg-purple-bg">
                <Buildings
                  className="size-6 text-purple"
                  weight="regular"
                />
              </AvatarFallback>
            </Avatar>
            <div className="flex flex-col gap-y-1 min-w-0 flex-1">
              <div className="flex items-center gap-x-2 min-w-0">
                <TruncateText
                  as="p"
                  className="text-text-primary text-sm font-medium w-full max-w-full"
                >
                  {props.item.name}
                </TruncateText>
                <Badge variant="purple" className="shrink-0">
                  {t('selectClinic.pendingTag')}
                </Badge>
              </div>
              <p className="text-text-secondary text-xs capitalize">
                {t('selectClinic.invitations.roleLabel', {
                  role: props.item.role
                })}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-x-1 shrink-0">
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    variant="ghost"
                    size="equal"
                    onClick={() => props.onReject(props.item.id)}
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
                    onClick={() => props.onAccept(props.item.id)}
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
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function ClinicList(props: ClinicListProps) {
  const { t } = useTranslation();
  const { selectClinic } = props;

  if (selectClinic.isLoadingInvitations) {
    return null;
  }

  const isEmpty = selectClinic.unifiedList.length === 0;

  if (isEmpty) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Buildings className="size-5" />
          </EmptyMedia>
          <EmptyTitle>{t('createClinic.profileCard.noClinics')}</EmptyTitle>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <ScrollArea className="max-h-[300px]">
      <div className="flex flex-col gap-y-3">
        {selectClinic.unifiedList.map((item) => {
          if (item.type === 'invitation') {
            return (
              <InvitationCard
                key={`invitation-${item.id}`}
                item={item}
                onAccept={selectClinic.handleAcceptInvitation}
                onReject={selectClinic.handleRejectInvitation}
                isAccepting={selectClinic.acceptingId === item.id}
                isRejecting={selectClinic.rejectingId === item.id}
                isLeaving={selectClinic.leavingIds.has(item.id)}
                onExitComplete={() =>
                  selectClinic.handleRemoveFromLeaving(item.id)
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
              hasAccess={item.hasAccess ?? true}
              isSelected={selectClinic.selectedClinicId === item.id}
              onSelect={selectClinic.handleSelect}
            />
          );
        })}
      </div>
    </ScrollArea>
  );
}
