import type { ReactNode } from 'react';
import type { CalendarEvent } from '@/@types/common/big-calendar';
import {
  ClockIcon,
  ReceiptIcon,
  ToothIcon,
  TrashIcon,
  UserIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger
} from '@/components/ui/context-menu';
import { useEventContextMenu } from '@/hooks/common/big-calendar-context-menu';

interface EventContextMenuProps {
  event: CalendarEvent;
  children: ReactNode;
}

export function EventContextMenu(props: EventContextMenuProps) {
  const { t } = useTranslation();
  const eventContextMenu = useEventContextMenu(props.event);

  if (!eventContextMenu.hasAnyAction || eventContextMenu.isDragging) {
    return <>{props.children}</>;
  }

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>{props.children}</ContextMenuTrigger>
      <ContextMenuContent>
        {eventContextMenu.canShowDetails && (
          <ContextMenuItem
            icon={<ToothIcon weight="bold" />}
            onSelect={eventContextMenu.handleShowDetails}
          >
            {t('bigCalendar.eventActions.showDetails')}
          </ContextMenuItem>
        )}
        {eventContextMenu.canViewPatient && (
          <ContextMenuItem
            icon={<UserIcon weight="bold" />}
            onSelect={eventContextMenu.handleViewPatient}
          >
            {t('bigCalendar.eventActions.viewPatient')}
          </ContextMenuItem>
        )}
        {eventContextMenu.canToggleLate && (
          <ContextMenuItem
            icon={<ClockIcon weight="bold" />}
            onSelect={eventContextMenu.handleToggleLate}
          >
            {t(
              eventContextMenu.isLate
                ? 'bigCalendar.eventActions.markOnTime'
                : 'bigCalendar.eventActions.markLate'
            )}
          </ContextMenuItem>
        )}
        {eventContextMenu.canPayInvoice && (
          <ContextMenuItem
            icon={<ReceiptIcon weight="bold" />}
            onSelect={eventContextMenu.handlePayInvoice}
          >
            {t('bigCalendar.eventActions.payInvoice')}
          </ContextMenuItem>
        )}
        {eventContextMenu.canDelete && (
          <>
            <ContextMenuSeparator />
            <ContextMenuItem
              icon={<TrashIcon weight="bold" />}
              destructive
              onSelect={eventContextMenu.handleDelete}
            >
              {t('bigCalendar.eventActions.deleteAppointment')}
            </ContextMenuItem>
          </>
        )}
      </ContextMenuContent>
    </ContextMenu>
  );
}
