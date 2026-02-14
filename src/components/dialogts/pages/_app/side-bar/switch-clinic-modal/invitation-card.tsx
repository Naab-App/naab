import { Buildings, CheckIcon, XIcon } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { IconButton } from '@/components/ui/icon-button';
import type { ModalUnifiedListItem } from '@/hooks/pages/_app/side-bar/switch-clinic-modal';

interface InvitationCardProps {
  item: ModalUnifiedListItem;
  isAccepting: boolean;
  isRejecting: boolean;
  isLeaving: boolean;
  onAccept: (id: string) => void;
  onReject: (id: string) => void;
  onExitComplete: () => void;
}

export function InvitationCard(props: InvitationCardProps) {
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
                <Buildings className="size-6 text-purple" weight="regular" />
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
            <IconButton
              size="equal"
              variant="ghost"
              icon={XIcon}
              iconProps={{ className: 'size-4', weight: 'bold' }}
              tooltip={t('switchClinic.invitations.rejectButton')}
              className="size-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
              onClick={() => props.onReject(props.item.id)}
              disabled={isDisabled}
              loading={props.isRejecting}
            />
            <IconButton
              size="equal"
              variant="ghost"
              icon={CheckIcon}
              iconProps={{ className: 'size-4', weight: 'bold' }}
              tooltip={t('switchClinic.invitations.acceptButton')}
              className="size-8 bg-purple hover:bg-purple-hover text-purple-foreground"
              onClick={() => props.onAccept(props.item.id)}
              disabled={isDisabled}
              loading={props.isAccepting}
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
