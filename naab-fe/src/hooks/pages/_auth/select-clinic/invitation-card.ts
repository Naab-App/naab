import { useCallback, useMemo } from 'react';
import type { MouseEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type { UnifiedListItem } from '@/hooks/pages/_auth/select-clinic';
import { cn } from '@/utils/common/cn';

interface UseInvitationCardProps {
  item: UnifiedListItem;
  onAccept: (id: string) => void;
  onReject: (id: string) => void;
  onCardClick: (item: UnifiedListItem) => void;
  isAccepting: boolean;
  isRejecting: boolean;
  isHighlighted: boolean;
}

export function useInvitationCard(props: UseInvitationCardProps) {
  const { t } = useTranslation();
  const isDisabled = props.isAccepting || props.isRejecting;

  const roleLabel = useMemo(
    () =>
      t('selectClinic.invitations.roleLabel', {
        role: t(`staff.roles.${props.item.role}`)
      }),
    [props.item.role, t]
  );

  const rootClassName = cn(
    'flex min-w-0 items-center justify-between rounded-2xl ps-5 pe-3 border py-4 w-full overflow-hidden',
    isDisabled ? 'cursor-default' : 'cursor-pointer',
    props.isHighlighted
      ? 'bg-invitation-bg border-invitation-border'
      : 'bg-background-surface/50 transition-colors duration-300',
    !props.isHighlighted &&
      !isDisabled &&
      'hover:bg-background-surface active:bg-background-surface/70'
  );

  const handleCardClick = useCallback(() => {
    if (isDisabled) {
      return;
    }

    props.onCardClick(props.item);
  }, [isDisabled, props.item, props.onCardClick]);

  const stopMenuEvent = useCallback((event: MouseEvent<HTMLElement>) => {
    event.stopPropagation();
  }, []);

  const handleAccept = useCallback(
    (event: MouseEvent<HTMLElement>) => {
      event.stopPropagation();
      props.onAccept(props.item.id);
    },
    [props.item.id, props.onAccept]
  );

  const handleReject = useCallback(
    (event: MouseEvent<HTMLElement>) => {
      event.stopPropagation();
      props.onReject(props.item.id);
    },
    [props.item.id, props.onReject]
  );

  return {
    isDisabled,
    roleLabel,
    rootClassName,
    handleCardClick,
    stopMenuEvent,
    handleAccept,
    handleReject
  };
}
