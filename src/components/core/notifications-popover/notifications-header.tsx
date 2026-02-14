import { ChecksIcon, XIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import {
  DynamicPopoverClose,
  useDynamicPopover
} from '@/components/ui/dynamic-popover';

interface NotificationsHeaderProps {
  unreadCount: number;
  onMarkAllAsRead: () => void;
}

export function NotificationsHeader(props: NotificationsHeaderProps) {
  const { t } = useTranslation();
  const { isMobile } = useDynamicPopover();

  return (
    <div className="flex items-center justify-between px-4 py-3 border-b border-border-subtle bg-background-surface">
      <div className="flex items-center gap-3">
        <h3 className="text-base font-semibold text-text-primary">
          {t('notifications.title')}
        </h3>
        {props.unreadCount > 0 && (
          <Button
            variant="link"
            size="link"
            className="text-xs font-medium gap-1.5 text-primary hover:text-primary/80"
            prefixIcon={ChecksIcon}
            prefixIconProps={{ className: 'size-4', weight: 'bold' }}
            onClick={props.onMarkAllAsRead}
          >
            {t('notifications.markAllAsRead')}
          </Button>
        )}
      </div>
      {isMobile && (
        <DynamicPopoverClose asChild>
          <Button variant="ghost" size="iconSm" aria-label={t('common.close')}>
            <XIcon className="size-5 text-text-secondary" weight="bold" />
          </Button>
        </DynamicPopoverClose>
      )}
    </div>
  );
}
