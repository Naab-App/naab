import { type ReactNode, memo } from 'react';
import type { CalendarEvent } from '@/@types/common/big-calendar';
import {
  ChecksIcon,
  ReceiptIcon,
  ToothIcon,
  TrashIcon,
  UserIcon,
  XIcon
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
  isDragging?: boolean;
}

function areEventContextMenuPropsEqual(
  prev: EventContextMenuProps,
  next: EventContextMenuProps
): boolean {
  if (prev.isDragging && next.isDragging) {
    return true;
  }

  return (
    prev.event === next.event &&
    prev.children === next.children &&
    Boolean(prev.isDragging) === Boolean(next.isDragging)
  );
}

export const EventContextMenu = memo(function EventContextMenu(
  props: EventContextMenuProps
) {
  const { t } = useTranslation();
  const eventContextMenu = useEventContextMenu(props.event, props.isDragging);

  if (!eventContextMenu.hasAnyAction || eventContextMenu.isDragging) {
    return <>{props.children}</>;
  }

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>{props.children}</ContextMenuTrigger>
      <ContextMenuContent>
        {eventContextMenu.canShowDetails && (
          <ContextMenuItem
            icon={<ToothIcon weight="duotone" />}
            onSelect={eventContextMenu.handleShowDetails}
          >
            {t('bigCalendar.navigateToVisit.confirm')}
          </ContextMenuItem>
        )}
        {eventContextMenu.canTogglePatientArrival && (
          <ContextMenuItem
            icon={
              eventContextMenu.patientArrived ? (
                <XIcon weight="regular" />
              ) : (
                <ChecksIcon weight="regular" />
              )
            }
            onSelect={eventContextMenu.handlePatientArrivalToggle}
          >
            {eventContextMenu.patientArrived
              ? t('bigCalendar.eventActions.patientNotArrived')
              : t('bigCalendar.eventActions.patientArrived')}
          </ContextMenuItem>
        )}
        {eventContextMenu.canPayInvoice && (
          <ContextMenuItem
            icon={<ReceiptIcon weight="duotone" />}
            onSelect={eventContextMenu.handlePayInvoice}
          >
            {t('bigCalendar.eventActions.payInvoice')}
          </ContextMenuItem>
        )}
        {eventContextMenu.canViewPatient && (
          <ContextMenuItem
            icon={<UserIcon weight="duotone" />}
            onSelect={eventContextMenu.handleViewPatient}
          >
            {t('bigCalendar.eventActions.viewPatient')}
          </ContextMenuItem>
        )}
        {eventContextMenu.canDelete && (
          <>
            <ContextMenuSeparator />
            <ContextMenuItem
              icon={<TrashIcon weight="duotone" />}
              destructive
              onSelect={eventContextMenu.handleDelete}
            >
              {t('bigCalendar.eventActions.deleteVisit')}
            </ContextMenuItem>
          </>
        )}
      </ContextMenuContent>
    </ContextMenu>
  );
}, areEventContextMenuPropsEqual);
