import { type CSSProperties, memo } from 'react';
import type { CalendarEvent } from '@/@types/common/big-calendar';
import type { MonthEventBadgeVariant } from '@/@types/common/components/big-calendar/shared/month-event-badge';
import { addMinutes, parseISO } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { useCalendarContext } from '@/components/common/big-calendar/calendar-context';
import { DefaultEventBadge } from '@/components/common/big-calendar/shared/month-event-badge/default-event-badge';
import { MonthCellBadge } from '@/components/common/big-calendar/shared/month-event-badge/month-cell-badge';
import { useCalendarUiNow } from '@/hooks/common/calendar-ui-now';
import { formatTimeInTimeZone } from '@/utils/common/time-zone';
import { deriveCalendarEventLateAndColor } from '@/utils/common/visit-status';

interface MonthEventBadgeProps {
  event: CalendarEvent;
  variant?: MonthEventBadgeVariant;
  className?: string;
  style?: CSSProperties;
  showPersonBadge?: boolean;
  enableHoverState?: boolean;
  showDragHoverIndicator?: boolean;
  showFocusRing?: boolean;
  displayTitle?: string | null;
  displayStartDate?: string;
  displayEndDate?: string;
  previewResizeDeltaMinutes?: number;
  previewResizeTopDeltaMinutes?: number;
}

function applyResizePreview(
  start: Date,
  end: Date,
  resizeTopDeltaMinutes: number,
  resizeDeltaMinutes: number
) {
  return {
    start:
      resizeTopDeltaMinutes !== 0
        ? addMinutes(start, resizeTopDeltaMinutes)
        : start,
    end:
      resizeDeltaMinutes !== 0 ? addMinutes(end, resizeDeltaMinutes) : end
  };
}

export const MonthEventBadge = memo(function MonthEventBadge(
  props: MonthEventBadgeProps
) {
  const { t, i18n } = useTranslation();
  const calendar = useCalendarContext();
  const calendarUiNow = useCalendarUiNow();
  const variant = props.variant ?? 'default';
  const showFocusRing = props.showFocusRing ?? true;
  const enableHoverState = props.enableHoverState ?? true;
  const locale = i18n.language === 'ar' ? 'ar-EG' : 'en-US';
  const baseStart = parseISO(props.displayStartDate ?? props.event.startDate);
  const baseEnd = parseISO(props.displayEndDate ?? props.event.endDate);
  const resizeTopDelta = props.previewResizeTopDeltaMinutes ?? 0;
  const resizeDelta = props.previewResizeDeltaMinutes ?? 0;
  const { start, end } = applyResizePreview(
    baseStart,
    baseEnd,
    resizeTopDelta,
    resizeDelta
  );
  const patientArrived = calendar.getEffectivePatientArrived(props.event);
  const { isLate } = deriveCalendarEventLateAndColor({
    status: props.event.status,
    effectiveScheduledAt: start,
    effectiveEndAt: end,
    patientArrived,
    now: calendarUiNow
  });
  const isSelected = calendar.isEventSelected(props.event.id);
  const isHighlighted = calendar.isEventHighlighted(props.event.id);
  const isReadOnly = props.event.isReadOnly ?? false;
  const doctorColor =
    calendar.view !== 'doctor' || isLate || !props.event.dentistId
      ? null
      : (calendar.doctors.find((d) => d.id === props.event.dentistId)?.color ??
        null);
  const displayTitle =
    props.displayTitle?.trim() ||
    props.event.title?.trim() ||
    t('bigCalendar.untitledVisit');
  const timeLabel = `${formatTimeInTimeZone(start, calendar.timeZone, locale)} - ${formatTimeInTimeZone(end, calendar.timeZone, locale)}`;
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      calendar.onEventPress?.(props.event);
    }
  };
  const handleClick = (event: React.MouseEvent<HTMLDivElement>) => {
    event.stopPropagation();
    if (event.ctrlKey) {
      if (props.event.isReadOnly) return;
      event.preventDefault();
      calendar.toggleEventSelection(props.event);
      return;
    }
    calendar.clearSelectedEvents();
    calendar.onEventPress?.(props.event);
  };
  const sharedBadgeProps = {
    event: props.event,
    displayTitle,
    timeLabel,
    doctorColor,
    isLate,
    isReadOnly,
    isSelected,
    isHighlighted,
    showFocusRing,
    enableHoverState,
    className: props.className,
    style: props.style,
    onKeyDown: handleKeyDown,
    onClick: handleClick
  };
  if (variant === 'month-cell') {
    return <MonthCellBadge {...sharedBadgeProps} />;
  }
  const compactTimeLabel = `${formatTimeInTimeZone(start, calendar.timeZone, locale)}-${formatTimeInTimeZone(end, calendar.timeZone, locale)}`;
  const dentistName =
    calendar.doctors.find((doctor) => doctor.id === props.event.dentistId)
      ?.name ?? props.event.user.name;
  const personBadgeName = dentistName || t('bigCalendar.unknownDentist');
  return (
    <DefaultEventBadge
      {...sharedBadgeProps}
      compactTimeLabel={compactTimeLabel}
      personBadgeName={personBadgeName}
      showPersonBadge={props.showPersonBadge ?? calendar.view !== 'doctor'}
      showDragHoverIndicator={props.showDragHoverIndicator ?? true}
    />
  );
});
