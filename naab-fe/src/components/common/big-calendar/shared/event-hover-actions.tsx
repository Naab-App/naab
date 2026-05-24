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
import {
  type CalendarContextValue,
  useCalendarContext
} from '@/components/common/big-calendar/calendar-context';
import { EventHoverActionButton } from '@/components/common/big-calendar/shared/event-hover-action-button';
import { createDynamicTooltipHandle } from '@/components/common/dynamic-tooltip-stable';
import { IconButtonTooltipGroup } from '@/components/ui/icon-button';
import { cn } from '@/utils/common/cn';
import { isVisitPatientAttendanceToggleable } from '@/utils/common/visit-status';

const ICON_CLASS = 'size-3.5';

const OVERLAY_ACTIONS_CLASS = cn(
  'absolute -top-1 end-0 z-30 flex items-center gap-0.5 rounded-lg',
  'border bg-background/95 px-0.5 py-0.5 shadow-md backdrop-blur-sm',
  'opacity-0 transition-opacity duration-150',
  'group-hover/badge:opacity-100 hover:opacity-100 has-[:focus-visible]:opacity-100',
  'pointer-events-none group-hover/badge:pointer-events-auto hover:pointer-events-auto has-[:focus-visible]:pointer-events-auto'
);

function hasQuickActionHandlers(calendar: CalendarContextValue): boolean {
  return !!(
    calendar.onViewPatientPress ||
    calendar.onShowDetails ||
    calendar.onPatientArrivalChange ||
    calendar.onPayInvoicePress
  );
}

function getCalendarEventQuickActionFlags(
  event: CalendarEvent,
  calendar: CalendarContextValue
) {
  const hasPatient = !!event.patientId;
  const hasVisitId = !!event.visitId;
  const hasPayableInvoice =
    !!event.invoiceId && !isOptimisticInvoiceId(event.invoiceId);

  return {
    showDetails: !!(calendar.onShowDetails && hasVisitId),
    toggleArrival:
      !!calendar.onPatientArrivalChange &&
      hasVisitId &&
      isVisitPatientAttendanceToggleable(event.status) &&
      !event.isReadOnly,
    payInvoice:
      !!calendar.onPayInvoicePress &&
      hasPayableInvoice &&
      event.invoiceStatus !== 'paid',
    viewPatient: !!(calendar.onViewPatientPress && hasPatient)
  };
}

function hasAnyQuickActionFlag(
  flags: ReturnType<typeof getCalendarEventQuickActionFlags>
): boolean {
  return (
    flags.showDetails ||
    flags.toggleArrival ||
    flags.payInvoice ||
    flags.viewPatient
  );
}

export function hasCalendarEventQuickActions(
  event: CalendarEvent,
  calendar: CalendarContextValue
): boolean {
  if (calendar.activeEventId !== null || !hasQuickActionHandlers(calendar)) {
    return false;
  }

  return hasAnyQuickActionFlag(
    getCalendarEventQuickActionFlags(event, calendar)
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

  if (calendar.activeEventId !== null || !hasQuickActionHandlers(calendar)) {
    return null;
  }

  const flags = getCalendarEventQuickActionFlags(props.event, calendar);
  if (!hasAnyQuickActionFlag(flags)) {
    return null;
  }

  const patientArrived = calendar.getEffectivePatientArrived(props.event);
  const buttonSize = variant === 'sheet' ? 'comfortable' : 'compact';

  const runAction = (action: () => void) => {
    tooltipHandle.close();
    props.onAction?.();
    action();
  };

  const handlePatientArrivalToggle = () => {
    tooltipHandle.close();
    const next = !patientArrived;
    calendar.setPendingPatientArrival(props.event.id, next);
    props.onAction?.();
    calendar.onPatientArrivalChange?.(props.event, next);
  };

  const content = (
    <>
      {flags.showDetails && (
        <EventHoverActionButton
          label={t('bigCalendar.navigateToVisit.confirm')}
          icon={<ToothIcon className={ICON_CLASS} weight="bold" />}
          onClick={() => runAction(() => calendar.onShowDetails?.(props.event))}
          size={buttonSize}
          immediatePress
        />
      )}
      {flags.toggleArrival && (
        <EventHoverActionButton
          label={
            patientArrived
              ? t('bigCalendar.eventActions.patientNotArrived')
              : t('bigCalendar.eventActions.patientArrived')
          }
          icon={
            patientArrived ? (
              <XIcon className={ICON_CLASS} weight="bold" />
            ) : (
              <ChecksIcon className={ICON_CLASS} weight="bold" />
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
      {flags.payInvoice && (
        <EventHoverActionButton
          label={t('bigCalendar.eventActions.payInvoice')}
          icon={<ReceiptIcon className={ICON_CLASS} weight="bold" />}
          onClick={() =>
            runAction(() => calendar.onPayInvoicePress?.(props.event))
          }
          size={buttonSize}
        />
      )}
      {flags.viewPatient && (
        <EventHoverActionButton
          label={t('bigCalendar.eventActions.viewPatient')}
          icon={<UserIcon className={ICON_CLASS} weight="bold" />}
          onClick={() =>
            runAction(() => calendar.onViewPatientPress?.(props.event))
          }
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
        className={OVERLAY_ACTIONS_CLASS}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
      >
        {content}
      </div>
    </IconButtonTooltipGroup>
  );
});
