import { Buildings, CheckIcon, XIcon } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { IconButton } from '@/components/ui/icon-button';
import type { UnifiedListItem } from '@/hooks/pages/_auth/select-clinic';

interface InvitationCardProps {
  item: UnifiedListItem;
  onAccept: (id: string) => void;
  onReject: (id: string) => void;
  isAccepting: boolean;
  isRejecting: boolean;
  isLeaving: boolean;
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
          <div className="flex items-center gap-x-3 min-w-0">
            <Avatar className="size-11 shrink-0">
              <AvatarFallback className="bg-purple-bg">
                <Buildings className="size-6 text-purple" weight="regular" />
              </AvatarFallback>
            </Avatar>
            <div className="flex flex-col gap-y-1 min-w-0">
              <div className="flex items-center gap-x-2 min-w-0">
                <TruncateText
                  as="p"
                  className="text-text-primary !max-w-[140px] text-sm font-medium w-full max-w-full"
                >
                  {props.item.name}
                </TruncateText>
                <Badge variant="purple" className="shrink-0">
                  {t('selectClinic.pendingTag')}
                </Badge>
              </div>
              <p className="text-text-secondary text-xs max-w-[220px] text-start truncate">
                {t('selectClinic.invitations.roleLabel', {
                  role: t(`staff.roles.${props.item.role}`)
                })}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-x-1 shrink-0">
            <IconButton
              variant="ghost"
              size="equal"
              icon={XIcon}
              iconProps={{ className: 'size-5', weight: 'bold' }}
              tooltip={t('selectClinic.invitations.decline')}
              onClick={() => props.onReject(props.item.id)}
              disabled={isDisabled}
              loading={props.isRejecting}
              className="size-9 text-text-secondary hover:text-destructive"
            />
            <IconButton
              variant="ghost"
              size="equal"
              icon={CheckIcon}
              iconProps={{ className: 'size-5', weight: 'bold' }}
              tooltip={t('selectClinic.invitations.accept')}
              onClick={() => props.onAccept(props.item.id)}
              disabled={isDisabled}
              loading={props.isAccepting}
              className="size-9 text-text-secondary hover:text-primary"
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
