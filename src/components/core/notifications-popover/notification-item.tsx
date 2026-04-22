import type { ConvexNotification } from '@/lib/convex/api';
import {
  ArrowSquareOutIcon,
  BellIcon,
  CalendarSlashIcon,
  CalendarPlusIcon,
  CheckIcon,
  ClockCountdownIcon,
  CoinsIcon,
  EnvelopeSimpleIcon,
  ReceiptIcon,
  ShieldCheckIcon,
  UserMinusIcon,
  UsersIcon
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
import {
  getConvexNotificationCopy,
  getConvexNotificationTimestamp
} from '@/utils/core/convex-notifications';
import { cn } from '@/utils/common/cn';

interface NotificationItemProps {
  notification: ConvexNotification;
  isMarkingAsRead?: boolean;
  onClick: (notification: ConvexNotification) => void;
  onMarkAsRead: (notification: ConvexNotification) => void;
  isActionable?: boolean;
}

function getNotificationVisuals(type: string) {
  switch (type) {
    case 'invoice_created':
      return {
        icon: ReceiptIcon,
        colorClass: 'text-blue-500 bg-blue-500/10'
      };
    case 'payment_received':
      return {
        icon: CoinsIcon,
        colorClass: 'text-green-500 bg-green-500/10'
      };
    case 'visit_assigned':
      return {
        icon: CalendarPlusIcon,
        colorClass: 'text-violet-500 bg-violet-500/10'
      };
    case 'visit_shifted':
      return {
        icon: ClockCountdownIcon,
        colorClass: 'text-amber-500 bg-amber-500/10'
      };
    case 'visits_bulk_shifted':
      return {
        icon: ClockCountdownIcon,
        colorClass: 'text-amber-500 bg-amber-500/10'
      };
    case 'visit_cancelled_by_other':
      return {
        icon: CheckIcon,
        colorClass: 'text-rose-500 bg-rose-500/10'
      };
    case 'visit_no_show_by_other':
      return {
        icon: CalendarSlashIcon,
        colorClass: 'text-rose-500 bg-rose-500/10'
      };
    case 'staff_added':
      return {
        icon: UsersIcon,
        colorClass: 'text-emerald-500 bg-emerald-500/10'
      };
    case 'staff_removed':
      return {
        icon: UserMinusIcon,
        colorClass: 'text-slate-500 bg-slate-500/10'
      };
    case 'permission_changed':
      return {
        icon: ShieldCheckIcon,
        colorClass: 'text-orange-500 bg-orange-500/10'
      };
    case 'clinic_invited':
      return {
        icon: EnvelopeSimpleIcon,
        colorClass: 'text-teal-500 bg-teal-500/10'
      };
    default:
      return {
        icon: BellIcon,
        colorClass: 'text-primary bg-primary/10'
      };
  }
}

function hasBody(body: string | null): boolean {
  return typeof body === 'string' && body.trim().length > 0;
}

export function NotificationItem(props: NotificationItemProps) {
  const { t, i18n } = useTranslation();
  const { icon: Icon, colorClass } = getNotificationVisuals(
    props.notification.type
  );
  const copy = getConvexNotificationCopy(props.notification, {
    language: i18n.language,
    t
  });
  const locale = i18n.language === 'ar' ? ar : enUS;
  const timeAgo = formatDistanceToNow(
    new Date(getConvexNotificationTimestamp(props.notification)),
    {
      addSuffix: true,
      locale
    }
  );
  const canPrimaryClick =
    !props.notification.isRead || Boolean(props.isActionable);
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
        <p
          className={cn(
            'text-sm',
            props.notification.isRead
              ? 'text-text-secondary'
              : 'font-medium text-text-primary'
          )}
        >
          {copy.title}
        </p>
        {hasBody(copy.body) && (
          <p className="line-clamp-2 text-xs text-text-tertiary">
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
          icon={
            <CheckIcon
              aria-hidden
              className="text-text-primary"
              weight="regular"
            />
          }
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
