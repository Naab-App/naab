import {
  CheckIcon,
  DotsThreeVerticalIcon,
  EnvelopeSimpleIcon,
  XIcon
} from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { IconButton } from '@/components/ui/icon-button';
import {
  Menu,
  MenuItem,
  MenuPopup,
  MenuTrigger
} from '@/components/ui/menu';
import { cn } from '@/utils/common/cn';
import type { UnifiedListItem } from '@/hooks/pages/_auth/select-clinic';

interface InvitationCardProps {
  item: UnifiedListItem;
  onAccept: (id: string) => void;
  onReject: (id: string) => void;
  onCardClick: (item: UnifiedListItem) => void;
  isAccepting: boolean;
  isRejecting: boolean;
  isLeaving: boolean;
  isHighlighted: boolean;
  onExitComplete: () => void;
}

export function InvitationCard(props: InvitationCardProps) {
  const { t } = useTranslation();
  const isDisabled = props.isAccepting || props.isRejecting;

  return (
    <AnimatePresence onExitComplete={props.onExitComplete}>
      {!props.isLeaving && (
        <motion.div
          data-select-clinic-invitation-id={props.item.id}
          initial={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0, marginBottom: 0 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          onClick={() => {
            if (isDisabled) {
              return;
            }
            props.onCardClick(props.item);
          }}
          className={cn(
            'flex min-w-0 items-center justify-between rounded-2xl ps-5 pe-3 border py-4 w-full overflow-hidden',
            isDisabled ? 'cursor-default' : 'cursor-pointer',
            props.isHighlighted
              ? 'bg-invitation-bg border-invitation-border'
              : 'bg-background-surface/50 transition-colors duration-300',
            !props.isHighlighted &&
              !isDisabled &&
              'hover:bg-background-surface active:bg-background-surface/70'
          )}
        >
          <div className="flex min-w-0 flex-1 items-center gap-x-3 overflow-hidden">
            <Avatar className="size-11 shrink-0">
              <AvatarFallback className="bg-invitation-bg">
                <EnvelopeSimpleIcon
                  className="size-6 text-invitation"
                  weight="regular"
                />
              </AvatarFallback>
            </Avatar>
            <div className="flex min-w-0 flex-1 flex-col items-start gap-y-1 overflow-hidden">
              <TruncateText
                as="p"
                className="w-fit min-w-0 max-w-64 text-start text-sm font-medium text-text-primary"
              >
                {props.item.name}
              </TruncateText>
              <TruncateText
                as="p"
                className="w-fit min-w-0 max-w-64 text-start text-xs text-text-secondary"
              >
                {t('selectClinic.invitations.roleLabel', {
                  role: t(`staff.roles.${props.item.role}`)
                })}
              </TruncateText>
            </div>
          </div>
          <div className="flex items-center shrink-0">
            <Menu>
              <MenuTrigger
                render={
                  <IconButton
                    variant="ghost"
                    size="equal"
                    icon={DotsThreeVerticalIcon}
                    iconProps={{ className: 'size-5' }}
                    tooltip={false}
                    disabled={isDisabled}
                    loading={isDisabled}
                    className="size-9 text-text-secondary"
                  />
                }
                onClick={(event) => event.stopPropagation()}
                onPointerDown={(event) => event.stopPropagation()}
              />
              <MenuPopup align="end" className="w-44">
                <MenuItem
                  className="cursor-pointer"
                  onClick={(event) => {
                    event.stopPropagation();
                    props.onAccept(props.item.id);
                  }}
                >
                  <CheckIcon className="size-4" />
                  {t('selectClinic.invitations.accept')}
                </MenuItem>
                <MenuItem
                  className="cursor-pointer"
                  variant="destructive"
                  onClick={(event) => {
                    event.stopPropagation();
                    props.onReject(props.item.id);
                  }}
                >
                  <XIcon className="size-4" />
                  {t('selectClinic.invitations.decline')}
                </MenuItem>
              </MenuPopup>
            </Menu>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
