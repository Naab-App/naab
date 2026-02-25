import type {
  NotificationResponse,
  NotificationType
} from '@/api/notifications/types';
import {
  CalendarPlusIcon,
  CoinsIcon,
  EnvelopeSimpleIcon,
  FileArrowDownIcon,
  ReceiptIcon,
  ShieldCheckIcon,
  TrophyIcon
} from '@phosphor-icons/react';
import { formatDistanceToNow } from 'date-fns';
import { ar, enUS } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';
import { cn } from '@/utils/common/cn';
import { getCurrencySymbol } from '@/utils/common/currency';

interface NotificationItemProps {
  notification: NotificationResponse;
  onMarkAsRead: (id: string) => void;
}

const NOTIFICATION_ICONS: Record<NotificationType, typeof ReceiptIcon> = {
  invoice_created: ReceiptIcon,
  payment_received: CoinsIcon,
  first_patient: TrophyIcon,
  visit_assigned: CalendarPlusIcon,
  permission_changed: ShieldCheckIcon,
  export_ready: FileArrowDownIcon,
  clinic_invited: EnvelopeSimpleIcon
};

const NOTIFICATION_COLORS: Record<NotificationType, string> = {
  invoice_created: 'text-blue-500 bg-blue-500/10',
  payment_received: 'text-green-500 bg-green-500/10',
  first_patient: 'text-amber-500 bg-amber-500/10',
  visit_assigned: 'text-violet-500 bg-violet-500/10',
  permission_changed: 'text-orange-500 bg-orange-500/10',
  export_ready: 'text-cyan-600 bg-cyan-500/10',
  clinic_invited: 'text-teal-500 bg-teal-500/10'
};

export function NotificationItem(props: NotificationItemProps) {
  const { t, i18n } = useTranslation();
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
  const handleClick = () => {
    if (!props.notification.isRead) {
      props.onMarkAsRead(props.notification.id);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className={cn(
        'flex w-full items-start gap-3 px-3 py-3 text-start rounded-lg border transition-colors',
        'bg-background-base border-border-default',
        !props.notification.isRead &&
          'border-primary/40 cursor-pointer bg-primary/5 hover:bg-primary/10 active:bg-primary/13'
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
              props.notification.descriptionKey as never,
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
}
