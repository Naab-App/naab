import { memo } from 'react';
import type { CalendarEvent } from '@/@types/common/big-calendar';
import {
  CheckCircleIcon,
  ProhibitIcon,
  ReceiptIcon,
  ToothIcon,
  UserIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { useCalendarContext } from '@/components/common/big-calendar/calendar-context';
import { EventHoverActionButton } from '@/components/common/big-calendar/shared/event-hover-action-button';
import { cn } from '@/utils/common/cn';

const ACCEPTABLE_STATUSES = [
  'draft',
  'scheduled',
  'confirmed',
  'no_show'
] as const;

const REJECTABLE_STATUSES = [
  'draft',
  'scheduled',
  'confirmed',
  'in_progress'
] as const;

interface EventHoverActionsProps {
  event: CalendarEvent;
}

export const EventHoverActions = memo(function EventHoverActions(
  props: EventHoverActionsProps
) {
  const { t } = useTranslation();
  const calendar = useCalendarContext();

  const isDragging = calendar.activeEventId !== null;
  const hasActions =
    calendar.onViewPatientPress ||
    calendar.onShowDetails ||
    calendar.onEventAccept ||
    calendar.onEventReject ||
    calendar.onPayInvoicePress;

  if (isDragging || !hasActions) {
    return null;
  }

  const hasPatient = Boolean(props.event.patientId);
  const hasVisitId = Boolean(props.event.visitId);
  const status = props.event.status;
  const isReadOnly = props.event.isReadOnly;

  const canAccept =
    hasVisitId &&
    status &&
    ACCEPTABLE_STATUSES.includes(status as (typeof ACCEPTABLE_STATUSES)[number]) &&
    !isReadOnly;

  const canReject =
    hasVisitId &&
    status &&
    REJECTABLE_STATUSES.includes(status as (typeof REJECTABLE_STATUSES)[number]) &&
    !isReadOnly;

  const hasPayableInvoice = Boolean(props.event.invoiceId);
  const canPayInvoice =
    hasPayableInvoice &&
    props.event.invoiceStatus !== 'paid' &&
    props.event.invoiceStatus !== 'cancelled';

  const handleViewPatient = () => {
    calendar.onViewPatientPress?.(props.event);
  };

  const handleShowDetails = () => {
    calendar.onShowDetails?.(props.event);
  };

  const handleAccept = () => {
    calendar.onEventAccept?.(props.event);
  };

  const handleReject = () => {
    calendar.onEventReject?.(props.event);
  };

  const handlePayInvoice = () => {
    calendar.onPayInvoicePress?.(props.event);
  };

  return (
    <div
      className={cn(
        'absolute -top-1 end-0 z-30 flex items-center gap-0.5 rounded-lg',
        'border bg-background/95 px-0.5 py-0.5 shadow-md backdrop-blur-sm',
        'opacity-0 transition-opacity duration-150',
        'group-hover/badge:opacity-100 hover:opacity-100 focus-within:opacity-100',
        'pointer-events-none group-hover/badge:pointer-events-auto hover:pointer-events-auto focus-within:pointer-events-auto'
      )}
    >
      {calendar.onShowDetails && hasVisitId && (
        <EventHoverActionButton
          label={t('bigCalendar.navigateToVisit.confirm')}
          icon={<ToothIcon className="size-3.5" weight="bold" />}
          onClick={handleShowDetails}
        />
      )}
      {calendar.onEventAccept && canAccept && (
        <EventHoverActionButton
          label={t('bigCalendar.eventActions.accept')}
          icon={<CheckCircleIcon className="size-3.5" weight="bold" />}
          onClick={handleAccept}
        />
      )}
      {calendar.onEventReject && canReject && (
        <EventHoverActionButton
          label={t('bigCalendar.eventActions.reject')}
          icon={<ProhibitIcon className="size-3.5" weight="bold" />}
          onClick={handleReject}
        />
      )}
      {calendar.onPayInvoicePress && canPayInvoice && (
        <EventHoverActionButton
          label={t('bigCalendar.eventActions.payInvoice')}
          icon={<ReceiptIcon className="size-3.5" weight="bold" />}
          onClick={handlePayInvoice}
        />
      )}
      {calendar.onViewPatientPress && hasPatient && (
        <EventHoverActionButton
          label={t('bigCalendar.eventActions.viewPatient')}
          icon={<UserIcon className="size-3.5" weight="bold" />}
          onClick={handleViewPatient}
        />
      )}
    </div>
  );
});
