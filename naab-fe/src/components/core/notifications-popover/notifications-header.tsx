import { ChecksIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { useInDrawer } from '@/components/ui/drawer';
import { cn } from '@/utils/common/cn';

interface NotificationsHeaderProps {
  unreadCount: number;
  isMarkAllPending?: boolean;
  onMarkAllAsRead: () => void;
}

export function NotificationsHeader(props: NotificationsHeaderProps) {
  const { t } = useTranslation();
  const inDrawer = useInDrawer();

  return (
    <div
      className={cn(
        'flex items-center gap-3 border-b border-border-subtle bg-background-base px-4 py-3',
        inDrawer && 'pt-0'
      )}
    >
      <h3 className="text-base font-semibold text-text-primary">
        {t('notifications.title')}
      </h3>
      {props.unreadCount > 0 && (
        <Button
          variant="link"
          size="link"
          className="gap-1.5 text-xs font-medium text-primary hover:text-primary/80"
          prefixIcon={ChecksIcon}
          prefixIconProps={{ className: 'size-4', weight: 'bold' }}
          disabled={props.isMarkAllPending}
          onClick={props.onMarkAllAsRead}
        >
          {t('notifications.markAllAsRead')}
        </Button>
      )}
    </div>
  );
}
