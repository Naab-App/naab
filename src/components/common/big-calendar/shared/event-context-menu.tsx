import type { ReactNode } from 'react';

import {
  CheckIcon,
  ClockIcon,
  ReceiptIcon,
  ToothIcon,
  TrashIcon,
  UserIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import type { CalendarEvent } from '@/@types/common/big-calendar';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger
} from '@/components/ui/context-menu';
import { useEventContextMenu } from '@/hooks/common';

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
        {eventContextMenu.canComplete && (
          <ContextMenuItem
            icon={<CheckIcon weight="bold" />}
            onSelect={eventContextMenu.handleStatusToggle}
          >
            {t('bigCalendar.eventActions.markComplete')}
          </ContextMenuItem>
        )}
        {eventContextMenu.canMarkLate && (
          <ContextMenuItem
            icon={<ClockIcon weight="bold" />}
            onSelect={eventContextMenu.handleMarkLate}
          >
            {t('bigCalendar.eventActions.markLate')}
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
