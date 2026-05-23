import { memo, useState } from 'react';
import type { CalendarEvent } from '@/@types/common/big-calendar';
import { isOptimisticInvoiceId } from '@/lib/convex/data/invoices/optimistics';
import {
  ChecksIcon,
  ReceiptIcon,
  ToothIcon,
  UserIcon,
  XIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import type { CalendarContextValue } from '@/@types/common/components/big-calendar/calendar-context';
import { useCalendarContext } from '@/components/common/big-calendar/calendar-context';
import { EventHoverActionButton } from '@/components/common/big-calendar/shared/event-hover-action-button';
import { createDynamicTooltipHandle } from '@/components/common/dynamic-tooltip-stable';
import { IconButtonTooltipGroup } from '@/components/ui/icon-button';
import { cn } from '@/utils/common/cn';
import { isVisitPatientAttendanceToggleable } from '@/utils/common/visit-status';

export function hasCalendarEventQuickActions(
  event: CalendarEvent,
  calendar: CalendarContextValue
): boolean {
  const isDragging = calendar.activeEventId !== null;
  const hasHandlers =
    calendar.onViewPatientPress ||
    calendar.onShowDetails ||
    calendar.onPatientArrivalChange ||
    calendar.onPayInvoicePress;

  if (isDragging || !hasHandlers) {
    return false;
  }

  const hasPatient = !!event.patientId;
  const hasVisitId = !!event.visitId;
  const status = event.status;
  const isReadOnly = event.isReadOnly;

  const canTogglePatientArrival =
    !!calendar.onPatientArrivalChange &&
    hasVisitId &&
    isVisitPatientAttendanceToggleable(status) &&
    !isReadOnly;

  const hasPayableInvoice =
    !!event.invoiceId && !isOptimisticInvoiceId(event.invoiceId);
  const canPayInvoice = hasPayableInvoice && event.invoiceStatus !== 'paid';

  return (
    !!(calendar.onShowDetails && hasVisitId) ||
    canTogglePatientArrival ||
    !!(calendar.onPayInvoicePress && canPayInvoice) ||
    !!(calendar.onViewPatientPress && hasPatient)
  );
}

interface EventHoverActionsProps {
  event: CalendarEvent;
  variant?: 'overlay' | 'sheet';
  onAction?: () => void;
}

export const EventHoverActions = memo(function EventHoverActions(
  props: EventHoverActionsProps
) {
  const { t } = useTranslation();
  const calendar = useCalendarContext();
  const variant = props.variant ?? 'overlay';
  const [tooltipHandle] = useState(createDynamicTooltipHandle);

  const isDragging = calendar.activeEventId !== null;
  const hasActions =
    calendar.onViewPatientPress ||
    calendar.onShowDetails ||
    calendar.onPatientArrivalChange ||
    calendar.onPayInvoicePress;

  if (isDragging || !hasActions) {
    return null;
  }

  const hasPatient = !!props.event.patientId;
  const hasVisitId = !!props.event.visitId;
  const status = props.event.status;
  const isReadOnly = props.event.isReadOnly;
  const patientArrived = calendar.getEffectivePatientArrived(props.event);

  const canTogglePatientArrival =
    !!calendar.onPatientArrivalChange &&
    hasVisitId &&
    isVisitPatientAttendanceToggleable(status) &&
    !isReadOnly;

  const hasPayableInvoice =
    !!props.event.invoiceId && !isOptimisticInvoiceId(props.event.invoiceId);
  const canPayInvoice =
    hasPayableInvoice && props.event.invoiceStatus !== 'paid';

  const closeTooltip = () => {
    tooltipHandle.close();
  };

  const handleViewPatient = () => {
    closeTooltip();
    props.onAction?.();
    calendar.onViewPatientPress?.(props.event);
  };

  const handleShowDetails = () => {
    closeTooltip();
    props.onAction?.();
    calendar.onShowDetails?.(props.event);
  };

  const handlePatientArrivalToggle = () => {
    closeTooltip();
    const currentArrived = calendar.getEffectivePatientArrived(props.event);
    const next = !currentArrived;
    calendar.setPendingPatientArrival(props.event.id, next);
    props.onAction?.();
    calendar.onPatientArrivalChange?.(props.event, next);
  };

  const handlePayInvoice = () => {
    closeTooltip();
    props.onAction?.();
    calendar.onPayInvoicePress?.(props.event);
  };

  const buttonSize = variant === 'sheet' ? 'comfortable' : 'compact';

  const content = (
    <>
      {calendar.onShowDetails && hasVisitId && (
        <EventHoverActionButton
          label={t('bigCalendar.navigateToVisit.confirm')}
          icon={<ToothIcon className="size-3.5" weight="bold" />}
          onClick={handleShowDetails}
          size={buttonSize}
          immediatePress
        />
      )}
      {canTogglePatientArrival && (
        <EventHoverActionButton
          label={
            patientArrived
              ? t('bigCalendar.eventActions.patientNotArrived')
              : t('bigCalendar.eventActions.patientArrived')
          }
          icon={
            patientArrived ? (
              <XIcon className="size-3.5" weight="bold" />
            ) : (
              <ChecksIcon className="size-3.5" weight="bold" />
            )
          }
          className={
            patientArrived
              ? 'hover:text-destructive hover:bg-destructive/10 active:bg-destructive/15'
              : 'hover:text-success hover:bg-success/12 active:bg-success/15'
          }
          onClick={handlePatientArrivalToggle}
          size={buttonSize}
        />
      )}
      {calendar.onPayInvoicePress && canPayInvoice && (
        <EventHoverActionButton
          label={t('bigCalendar.eventActions.payInvoice')}
          icon={<ReceiptIcon className="size-3.5" weight="bold" />}
          onClick={handlePayInvoice}
          size={buttonSize}
        />
      )}
      {calendar.onViewPatientPress && hasPatient && (
        <EventHoverActionButton
          label={t('bigCalendar.eventActions.viewPatient')}
          icon={<UserIcon className="size-3.5" weight="bold" />}
          onClick={handleViewPatient}
          size={buttonSize}
          immediatePress
        />
      )}
    </>
  );

  if (variant === 'sheet') {
    return (
      <IconButtonTooltipGroup handle={tooltipHandle} side="top">
        <div className="flex w-full flex-wrap items-center justify-center gap-2">
          {content}
        </div>
      </IconButtonTooltipGroup>
    );
  }

  return (
    <IconButtonTooltipGroup handle={tooltipHandle} side="top">
      <div
        className={cn(
          'absolute -top-1 end-0 z-30 flex items-center gap-0.5 rounded-lg',
          'border bg-background/95 px-0.5 py-0.5 shadow-md backdrop-blur-sm',
          'opacity-0 transition-opacity duration-150',
          'group-hover/badge:opacity-100 hover:opacity-100 has-[:focus-visible]:opacity-100',
          'pointer-events-none group-hover/badge:pointer-events-auto hover:pointer-events-auto has-[:focus-visible]:pointer-events-auto'
        )}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
      >
        {content}
      </div>
    </IconButtonTooltipGroup>
  );
});
