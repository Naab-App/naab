import type {
  NotificationResponse,
  NotificationType
} from '@/api/notifications/types';
import {
  CalendarPlusIcon,
  CheckIcon,
  CoinsIcon,
  DownloadSimpleIcon,
  EnvelopeSimpleIcon,
  FileArrowDownIcon,
  ReceiptIcon,
  ShieldCheckIcon
} from '@phosphor-icons/react';
import { formatDistanceToNow } from 'date-fns';
import { ar, enUS } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger
} from '@/components/ui/context-menu';
import { useNotificationItem } from '@/hooks/core/notification-item';
import { cn } from '@/utils/common/cn';
import { getCurrencySymbol } from '@/utils/common/currency';

interface NotificationItemProps {
  notification: NotificationResponse;
  onClick: (notification: NotificationResponse) => void;
  isActionable?: boolean;
}

const NOTIFICATION_ICONS: Record<NotificationType, typeof ReceiptIcon> = {
  invoice_created: ReceiptIcon,
  payment_received: CoinsIcon,
  visit_assigned: CalendarPlusIcon,
  permission_changed: ShieldCheckIcon,
  export_ready: FileArrowDownIcon,
  clinic_invited: EnvelopeSimpleIcon
};

function resolveDescriptionKey(notification: NotificationResponse): string {
  if (notification.type !== 'payment_received') {
    return notification.descriptionKey;
  }
  const meta = (notification.metadata ?? null) as Record<
    string,
    unknown
  > | null;
  const payerName =
    meta && typeof meta.payerName === 'string' ? meta.payerName.trim() : '';
  if (payerName.length > 0) {
    return 'notifications.types.paymentReceived.descriptionWithPayer';
  }

  return notification.descriptionKey;
}

const NOTIFICATION_COLORS: Record<NotificationType, string> = {
  invoice_created: 'text-blue-500 bg-blue-500/10',
  payment_received: 'text-green-500 bg-green-500/10',
  visit_assigned: 'text-violet-500 bg-violet-500/10',
  permission_changed: 'text-orange-500 bg-orange-500/10',
  export_ready: 'text-cyan-600 bg-cyan-500/10',
  clinic_invited: 'text-teal-500 bg-teal-500/10'
};

export function NotificationItem(props: NotificationItemProps) {
  const { t, i18n } = useTranslation();
  const notificationItem = useNotificationItem(props.notification);
  const Icon = NOTIFICATION_ICONS[props.notification.type];
  const colorClass = NOTIFICATION_COLORS[props.notification.type];
  const locale = i18n.language === 'ar' ? ar : enUS;
  const timestamp =
    typeof props.notification.createdAt === 'string'
      ? new Date(props.notification.createdAt)
      : props.notification.createdAt;
  const timeAgo = formatDistanceToNow(timestamp, {
    addSuffix: true,
    locale
  });
  const canPrimaryClick =
    !props.notification.isRead || Boolean(props.isActionable);
  const isButtonDisabled =
    !canPrimaryClick && !notificationItem.showContextMenu;
  const handleClick = () => {
    if (!canPrimaryClick) {
      return;
    }
    props.onClick(props.notification);
  };

  const tileButton = (
    <button
      type="button"
      disabled={isButtonDisabled}
      onClick={handleClick}
      className={cn(
        'flex w-full items-start gap-3 px-3 py-3 text-start rounded-lg border transition-colors',
        'bg-background-base border-border-default',
        !props.notification.isRead &&
          'border-primary/40 cursor-pointer bg-primary/5 hover:bg-primary/10 active:bg-primary/13',
        props.notification.isRead &&
          props.isActionable &&
          'cursor-pointer hover:bg-secondary/40 active:bg-secondary/60',
        isButtonDisabled && 'cursor-default',
        notificationItem.showContextMenu &&
          !canPrimaryClick &&
          'cursor-context-menu'
      )}
    >
      <div className="relative shrink-0">
        <div className={cn('rounded-lg p-2', colorClass)}>
          <Icon className="size-5" weight="fill" />
        </div>
        {!props.notification.isRead && (
          <span className="absolute -top-0.5 start-0 -translate-x-1/2 rtl:translate-x-1/2 size-2.5 rounded-full bg-primary ring-2 ring-background-base" />
        )}
      </div>
      <div className="flex flex-col gap-0.5 min-w-0 flex-1 text-start">
        <p
          className={cn(
            'text-sm',
            props.notification.isRead
              ? 'text-text-secondary'
              : 'font-medium text-text-primary'
          )}
        >
          {t(props.notification.titleKey)}
        </p>
        <p className="text-xs text-text-tertiary line-clamp-2">
          {String(
            t(
              resolveDescriptionKey(props.notification) as never,
              {
                ...(props.notification.metadata as Record<string, unknown>),
                currencySymbol: getCurrencySymbol()
              } as never
            )
          )}
        </p>
        <p className="text-xs text-text-tertiary mt-0.5">{timeAgo}</p>
      </div>
    </button>
  );

  if (!notificationItem.showContextMenu) {
    return tileButton;
  }

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>{tileButton}</ContextMenuTrigger>
      <ContextMenuContent className="min-w-44">
        {notificationItem.hasDownloadAction && (
          <ContextMenuItem
            disabled={notificationItem.isDownloading}
            icon={
              <DownloadSimpleIcon
                aria-hidden
                className="text-text-primary"
                weight="regular"
              />
            }
            onSelect={() => {
              void notificationItem.handleDownloadExport();
            }}
          >
            {t('notifications.contextMenu.downloadExport')}
          </ContextMenuItem>
        )}
        {notificationItem.showMarkAsReadAction && (
          <ContextMenuItem
            icon={
              <CheckIcon
                aria-hidden
                className="text-text-primary"
                weight="regular"
              />
            }
            onSelect={notificationItem.handleMarkAsReadFromMenu}
          >
            {t('notifications.contextMenu.markAsRead')}
          </ContextMenuItem>
        )}
      </ContextMenuContent>
    </ContextMenu>
  );
}
