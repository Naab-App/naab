import type { NotificationResponse } from '@/lib/convex/data/notifications';
import type { Icon } from '@phosphor-icons/react';
import {
  ArrowSquareOutIcon,
  BellIcon,
  CalendarPlusIcon,
  CalendarSlashIcon,
  CheckIcon,
  ClockCountdownIcon,
  CoinsIcon,
  CreditCardIcon,
  EnvelopeSimpleIcon,
  ReceiptIcon,
  ShieldCheckIcon,
  UserMinusIcon,
  UsersIcon
} from '@phosphor-icons/react';
import { formatDistanceToNow } from 'date-fns';
import { ar, enUS } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger
} from '@/components/ui/context-menu';
import { cn } from '@/utils/common/cn';
import {
  getNotificationCopy,
  getNotificationTimestamp
} from '@/utils/core/notifications/notification-copy';

interface NotificationItemProps {
  notification: NotificationResponse;
  isMarkingAsRead?: boolean;
  onClick: (notification: NotificationResponse) => void;
  onMarkAsRead: (notification: NotificationResponse) => void;
  isActionable?: boolean;
}

type NotificationVisualTuple = readonly [Icon, string];

const defaultNotificationVisuals: NotificationVisualTuple = [
  BellIcon,
  'text-primary bg-primary/10'
];

const notificationVisualsByType: Partial<
  Record<string, NotificationVisualTuple>
> = {
  invoice_created: [ReceiptIcon, 'text-blue-500 bg-blue-500/10'],
  payment_received: [CoinsIcon, 'text-green-500 bg-green-500/10'],
  visit_assigned: [CalendarPlusIcon, 'text-violet-500 bg-violet-500/10'],
  visit_shifted: [ClockCountdownIcon, 'text-amber-500 bg-amber-500/10'],
  visits_bulk_shifted: [ClockCountdownIcon, 'text-amber-500 bg-amber-500/10'],
  visit_cancelled_by_other: [CheckIcon, 'text-rose-500 bg-rose-500/10'],
  visit_no_show_by_other: [CalendarSlashIcon, 'text-rose-500 bg-rose-500/10'],
  staff_added: [UsersIcon, 'text-emerald-500 bg-emerald-500/10'],
  staff_removed: [UserMinusIcon, 'text-slate-500 bg-slate-500/10'],
  permission_changed: [ShieldCheckIcon, 'text-orange-500 bg-orange-500/10'],
  clinic_invited: [EnvelopeSimpleIcon, 'text-teal-500 bg-teal-500/10'],
  trial_ending: [ClockCountdownIcon, 'text-amber-500 bg-amber-500/10'],
  plan_changed: [CreditCardIcon, 'text-cyan-500 bg-cyan-500/10']
};

function getNotificationVisuals(type: string) {
  const [icon, colorClass] =
    notificationVisualsByType[type] ?? defaultNotificationVisuals;

  return { icon, colorClass };
}

function hasBody(body: string | null): boolean {
  return typeof body === 'string' && body.trim().length > 0;
}

export function NotificationItem(props: NotificationItemProps) {
  const { t, i18n } = useTranslation();
  const { icon: Icon, colorClass } = getNotificationVisuals(
    props.notification.type
  );
  const copy = getNotificationCopy(props.notification, {
    language: i18n.language,
    t
  });
  const locale = i18n.language === 'ar' ? ar : enUS;
  const timeAgo = formatDistanceToNow(
    new Date(getNotificationTimestamp(props.notification)),
    {
      addSuffix: true,
      locale
    }
  );
  const canPrimaryClick = !props.notification.isRead || !!props.isActionable;
  const showMarkAsReadAction =
    !props.notification.isRead && !props.isMarkingAsRead;
  const showContextMenu = showMarkAsReadAction;
  const isButtonDisabled = !canPrimaryClick && !showContextMenu;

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
        'flex w-full items-start gap-3 rounded-lg border bg-background-base px-3 py-3 text-start transition-colors',
        'border-border-default',
        !props.notification.isRead &&
          'cursor-pointer border-primary/40 bg-primary/5 hover:bg-primary/10 active:bg-primary/13',
        props.notification.isRead &&
          props.isActionable &&
          'cursor-pointer hover:bg-secondary/40 active:bg-secondary/60',
        isButtonDisabled && 'cursor-default',
        showContextMenu && !canPrimaryClick && 'cursor-context-menu'
      )}
    >
      <div className="relative shrink-0">
        <div className={cn('rounded-lg p-2', colorClass)}>
          <Icon className="size-5" weight="fill" />
        </div>
        {!props.notification.isRead && (
          <span className="absolute -top-0.5 start-0 size-2.5 -translate-x-1/2 rounded-full bg-primary ring-2 ring-background-base rtl:translate-x-1/2" />
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 text-start">
        <div className="flex min-w-0 items-center">
          <TruncateText
            className={cn(
              'w-fit max-w-fit text-sm',
              props.notification.isRead
                ? 'text-text-secondary'
                : 'font-medium text-text-primary'
            )}
          >
            {copy.title}
          </TruncateText>
        </div>
        {hasBody(copy.body) && (
          <p className="min-w-0 max-w-full wrap-anywhere line-clamp-2 text-xs text-text-tertiary">
            {copy.body}
          </p>
        )}
        <p className="mt-0.5 text-xs text-text-tertiary">{timeAgo}</p>
      </div>
      {props.isActionable && (
        <ArrowSquareOutIcon
          className="mt-0.5 size-4 shrink-0 text-text-tertiary"
          weight="regular"
        />
      )}
    </button>
  );

  if (!showContextMenu) {
    return tileButton;
  }

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>{tileButton}</ContextMenuTrigger>
      <ContextMenuContent className="min-w-44">
        <ContextMenuItem
          icon={<CheckIcon className="text-text-primary" weight="regular" />}
          onSelect={() => {
            props.onMarkAsRead(props.notification);
          }}
        >
          {t('notifications.contextMenu.markAsRead')}
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}
