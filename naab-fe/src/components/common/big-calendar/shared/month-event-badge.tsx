import { type CSSProperties, memo, useMemo } from 'react';
import type { CalendarEvent } from '@/@types/common/big-calendar';
import type { MonthEventBadgeVariant } from '@/@types/common/components/big-calendar/shared/month-event-badge';
import { addMinutes, parseISO } from 'date-fns';
import { useTheme } from 'next-themes';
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
  displayStartDate?: string;
  displayEndDate?: string;
  previewDeltaMinutes?: number;
  previewResizeDeltaMinutes?: number;
  previewResizeTopDeltaMinutes?: number;
}

export const MonthEventBadge = memo(function MonthEventBadge(
  props: MonthEventBadgeProps
) {
  const { t, i18n } = useTranslation();
  const calendar = useCalendarContext();
  const theme = useTheme();

  const isDark = theme.resolvedTheme === 'dark';
  const variant = props.variant ?? 'default';
  const showFocusRing = props.showFocusRing ?? true;
  const enableHoverState = props.enableHoverState ?? true;
  const locale = i18n.language === 'ar' ? 'ar-EG' : 'en-US';
  const originalStart = parseISO(
    props.displayStartDate ?? props.event.startDate
  );
  const originalEnd = parseISO(props.displayEndDate ?? props.event.endDate);

  const previewDelta = props.previewDeltaMinutes ?? 0;
  const previewResizeDelta = props.previewResizeDeltaMinutes ?? 0;
  const previewResizeTopDelta = props.previewResizeTopDeltaMinutes ?? 0;

  const start =
    previewDelta !== 0
      ? addMinutes(originalStart, previewDelta)
      : previewResizeTopDelta !== 0
        ? addMinutes(originalStart, previewResizeTopDelta)
        : originalStart;
  const end =
    previewDelta !== 0
      ? addMinutes(originalEnd, previewDelta)
      : previewResizeDelta !== 0
        ? addMinutes(originalEnd, previewResizeDelta)
        : originalEnd;

  const calendarUiNow = useCalendarUiNow();
  const effectivePatientArrivedAtIso = calendar.getEffectivePatientArrivedAtIso(
    props.event
  );
  const derivedLate = useMemo(() => {
    const baseStart = parseISO(props.displayStartDate ?? props.event.startDate);
    const baseEnd = parseISO(props.displayEndDate ?? props.event.endDate);
    const effectiveScheduledAt =
      previewDelta !== 0
        ? addMinutes(baseStart, previewDelta)
        : previewResizeTopDelta !== 0
          ? addMinutes(baseStart, previewResizeTopDelta)
          : baseStart;
    const effectiveEndAt =
      previewDelta !== 0
        ? addMinutes(baseEnd, previewDelta)
        : previewResizeDelta !== 0
          ? addMinutes(baseEnd, previewResizeDelta)
          : baseEnd;

    return deriveCalendarEventLateAndColor({
      status: props.event.status,
      effectiveScheduledAt,
      effectiveEndAt,
      patientArrivedAtIso: effectivePatientArrivedAtIso,
      now: calendarUiNow
    });
  }, [
    props.event.startDate,
    props.event.endDate,
    props.displayStartDate,
    props.displayEndDate,
    previewDelta,
    previewResizeDelta,
    previewResizeTopDelta,
    props.event.status,
    effectivePatientArrivedAtIso,
    calendarUiNow
  ]);
  const isLate = derivedLate.isLate;
  const isSelected = calendar.isEventSelected(props.event.id);
  const isHighlighted = calendar.isEventHighlighted(props.event.id);
  const isReadOnly = props.event.isReadOnly ?? false;

  const doctorColor = useMemo(() => {
    if (calendar.view !== 'doctor' || isLate || !props.event.dentistId)
      return null;
    const doctor = calendar.doctors.find((d) => d.id === props.event.dentistId);

    return doctor?.color ?? null;
  }, [calendar.view, calendar.doctors, props.event.dentistId, isLate]);

  const personBadgeName = useMemo(() => {
    const dentistName =
      calendar.doctors.find((doctor) => doctor.id === props.event.dentistId)
        ?.name ?? props.event.user.name;

    return dentistName || t('bigCalendar.unknownDentist');
  }, [calendar.doctors, props.event.dentistId, props.event.user.name, t]);

  const timeLabel = `${formatTimeInTimeZone(start, calendar.timeZone, locale)} - ${formatTimeInTimeZone(end, calendar.timeZone, locale)}`;
  const compactTimeLabel = `${formatTimeInTimeZone(start, calendar.timeZone, locale)}-${formatTimeInTimeZone(end, calendar.timeZone, locale)}`;

  const displayTitle =
    props.event.title?.trim() || t('bigCalendar.untitledVisit');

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

  if (variant === 'month-cell') {
    return (
      <MonthCellBadge
        event={props.event}
        displayTitle={displayTitle}
        timeLabel={timeLabel}
        doctorColor={doctorColor}
        isDark={isDark}
        isLate={isLate}
        isReadOnly={isReadOnly}
        isSelected={isSelected}
        isHighlighted={isHighlighted}
        showFocusRing={showFocusRing}
        enableHoverState={enableHoverState}
        className={props.className}
        style={props.style}
        onKeyDown={handleKeyDown}
        onClick={handleClick}
      />
    );
  }

  const showPersonBadge = props.showPersonBadge ?? calendar.view !== 'doctor';
  const showDragHoverIndicator = props.showDragHoverIndicator ?? true;

  return (
    <DefaultEventBadge
      event={props.event}
      displayTitle={displayTitle}
      timeLabel={timeLabel}
      compactTimeLabel={compactTimeLabel}
      personBadgeName={personBadgeName}
      doctorColor={doctorColor}
      isDark={isDark}
      isLate={isLate}
      isReadOnly={isReadOnly}
      isSelected={isSelected}
      isHighlighted={isHighlighted}
      showFocusRing={showFocusRing}
      enableHoverState={enableHoverState}
      showPersonBadge={showPersonBadge}
      showDragHoverIndicator={showDragHoverIndicator}
      className={props.className}
      style={props.style}
      onKeyDown={handleKeyDown}
      onClick={handleClick}
    />
  );
});
