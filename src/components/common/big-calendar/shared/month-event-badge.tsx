import {
  type CSSProperties,
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import type { CalendarEvent } from '@/@types/common/big-calendar';
import {
  ClockIcon,
  LockIcon,
  ToothIcon,
  UserCircleIcon
} from '@phosphor-icons/react';
import { addMinutes, differenceInMinutes, parseISO } from 'date-fns';
import { useTheme } from 'next-themes';
import { useTranslation } from 'react-i18next';
import { useCalendarContext } from '@/components/common/big-calendar/calendar-context';
import { EventContextMenu } from '@/components/common/big-calendar/shared/event-context-menu';
import { EventHoverActions } from '@/components/common/big-calendar/shared/event-hover-actions';
import { TruncateText } from '@/components/common/truncate-text';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/utils/common/cn';
import { formatTimeInTimeZone } from '@/utils/common/time-zone';

function lightenHex(hex: string, amount: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const lr = Math.round(r + (255 - r) * amount);
  const lg = Math.round(g + (255 - g) * amount);
  const lb = Math.round(b + (255 - b) * amount);

  return `#${lr.toString(16).padStart(2, '0')}${lg.toString(16).padStart(2, '0')}${lb.toString(16).padStart(2, '0')}`;
}

function darkenHex(hex: string, amount: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const dr = Math.round(r + (11 - r) * amount);
  const dg = Math.round(g + (13 - g) * amount);
  const db = Math.round(b + (17 - b) * amount);

  return `#${dr.toString(16).padStart(2, '0')}${dg.toString(16).padStart(2, '0')}${db.toString(16).padStart(2, '0')}`;
}

type MonthEventBadgeVariant = 'default' | 'month-cell';

interface MonthEventBadgeProps {
  event: CalendarEvent;
  variant?: MonthEventBadgeVariant;
  className?: string;
  style?: CSSProperties;
  previewDeltaMinutes?: number;
  previewResizeDeltaMinutes?: number;
}

type BadgeLayout = 'full' | 'compact' | 'minimal';

export const MonthEventBadge = memo(function MonthEventBadge(props: MonthEventBadgeProps) {
  const { t, i18n } = useTranslation();
  const calendar = useCalendarContext();
  const theme = useTheme();

  const isDark = theme.resolvedTheme === 'dark';
  const isDragging = calendar.activeEventId !== null;
  const variant = props.variant ?? 'default';
  const locale = i18n.language === 'ar' ? 'ar-EG' : 'en-US';
  const originalStart = parseISO(props.event.startDate);
  const originalEnd = parseISO(props.event.endDate);

  const previewDelta = props.previewDeltaMinutes ?? 0;
  const previewResizeDelta = props.previewResizeDeltaMinutes ?? 0;

  const start =
    previewDelta !== 0
      ? addMinutes(originalStart, previewDelta)
      : originalStart;
  const end =
    previewDelta !== 0
      ? addMinutes(originalEnd, previewDelta)
      : previewResizeDelta !== 0
        ? addMinutes(originalEnd, previewResizeDelta)
        : originalEnd;

  const isSelected = calendar.isEventSelected(props.event.id);
  const contentRef = useRef<HTMLDivElement>(null);
  const rafIdRef = useRef<number | null>(null);
  const isRecalculatingRef = useRef(false);
  const [layout, setLayout] = useState<BadgeLayout>('full');
  const [_layoutTick, setLayoutTick] = useState(0);

  const durationMinutes = differenceInMinutes(end, start);
  const isShortEvent = durationMinutes <= 20;

  const triggerLayoutRecalc = useCallback(() => {
    isRecalculatingRef.current = true;
    setLayout('full');
    setLayoutTick((prev) => prev + 1);
  }, []);

  const scheduleLayoutRecalc = useCallback(() => {
    if (rafIdRef.current !== null) return;
    rafIdRef.current = requestAnimationFrame(() => {
      rafIdRef.current = null;
      triggerLayoutRecalc();
    });
  }, [triggerLayoutRecalc]);

  useEffect(() => {
    if (variant === 'month-cell') return;
    triggerLayoutRecalc();
  }, [triggerLayoutRecalc, variant]);

  useEffect(() => {
    if (variant === 'month-cell') return;
    const element = contentRef.current;
    if (!element) return;
    const observer = new ResizeObserver(() => {
      scheduleLayoutRecalc();
    });
    observer.observe(element);

    return () => observer.disconnect();
  }, [scheduleLayoutRecalc, variant]);

  useEffect(() => {
    return () => {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (variant === 'month-cell') return;
    if (!isRecalculatingRef.current) return;
    const element = contentRef.current;
    if (!element) {
      isRecalculatingRef.current = false;

      return;
    }
    const isOverflowing = element.scrollHeight - element.clientHeight > 1;

    if (isOverflowing && layout === 'full') {
      setLayout('compact');

      return;
    }

    if (isOverflowing && layout === 'compact') {
      setLayout('minimal');

      return;
    }

    isRecalculatingRef.current = false;
  }, [layout, variant]);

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
      if (props.event.isReadOnly) {
        return;
      }
      event.preventDefault();
      calendar.toggleEventSelection(props.event);

      return;
    }
    calendar.clearSelectedEvents();
    calendar.onEventPress?.(props.event);
  };

  const displayTitle =
    props.event.title?.trim() || t('bigCalendar.untitledVisit');

  const timeLabel = `${formatTimeInTimeZone(start, calendar.timeZone, locale)} - ${formatTimeInTimeZone(
    end,
    calendar.timeZone,
    locale
  )}`;

  const isLate = props.event.isLate ?? false;

  const doctorColor = useMemo(() => {
    if (calendar.view !== 'doctor' || isLate || !props.event.dentistId)
      return null;
    const doctor = calendar.doctors.find((d) => d.id === props.event.dentistId);

    return doctor?.color ?? null;
  }, [calendar.view, calendar.doctors, props.event.dentistId, isLate]);

  const isReadOnly = props.event.isReadOnly ?? false;

  if (variant === 'month-cell') {
    const monthCellIcon = isReadOnly ? (
      <LockIcon weight="fill" color="white" />
    ) : isLate ? (
      <ClockIcon weight="fill" color="white" />
    ) : (
      <ToothIcon weight="fill" color="white" />
    );

    return (
      <EventContextMenu event={props.event} isDragging={isDragging}>
        <div
          role="button"
          tabIndex={0}
          aria-pressed={isSelected}
          className={cn(
            'group/badge relative mx-1 flex h-full select-none rounded-md px-2 py-1 text-xs cursor-pointer transition-colors',
            isLate
              ? 'text-slate-600 border border-slate-300 bg-slate-50 hover:bg-slate-100 transition-colors dark:text-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800'
              : doctorColor
                ? 'border'
                : 'text-primary border border-primary/15',
            !isLate &&
              !doctorColor &&
              (isSelected ? 'bg-primary-light-active' : 'bg-primary-light'),
            !isLate && !doctorColor && 'hover:bg-primary-light-active/80',
            'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring',
            props.className
          )}
          style={{
            ...props.style,
            ...(!isLate && doctorColor
              ? {
                  color: isDark ? lightenHex(doctorColor, 0.4) : doctorColor,
                  backgroundColor: isDark
                    ? darkenHex(doctorColor, isSelected ? 0.75 : 0.85)
                    : lightenHex(doctorColor, isSelected ? 0.8 : 0.88),
                  borderColor: isDark
                    ? darkenHex(doctorColor, 0.7)
                    : lightenHex(doctorColor, 0.7)
                }
              : {})
          }}
          onKeyDown={handleKeyDown}
          onClick={handleClick}
        >
          <EventHoverActions event={props.event} />
          <div className="flex min-h-0 w-full flex-col gap-0.5 overflow-hidden">
            <div className="flex items-center justify-between gap-1">
              <TruncateText as="p" className="min-w-0 font-semibold">
                {displayTitle}
              </TruncateText>
              <div
                className={cn(
                  'size-4.5 shrink-0 rounded-lg flex justify-center items-center',
                  isLate ? 'bg-slate-500' : !doctorColor && 'bg-primary/80'
                )}
                style={
                  !isLate && doctorColor
                    ? {
                        backgroundColor: isDark
                          ? darkenHex(doctorColor, 0.35)
                          : lightenHex(doctorColor, 0.2)
                      }
                    : undefined
                }
              >
                {monthCellIcon}
              </div>
            </div>
            <TruncateText
              className={cn(
                isLate
                  ? 'text-slate-500 dark:text-slate-400'
                  : 'text-text-secondary'
              )}
            >
              {timeLabel}
            </TruncateText>
          </div>
        </div>
      </EventContextMenu>
    );
  }

  const isCompact = layout === 'compact';
  const isMinimal = layout === 'minimal' || isShortEvent;

  const isDoctorView = calendar.view === 'doctor';
  const personBadgeName = isDoctorView
    ? props.event.patientName || t('bigCalendar.unknownPatient')
    : props.event.user.name;

  const topEndIcon = isReadOnly ? (
    <LockIcon weight="fill" color="white" />
  ) : isLate ? (
    <ClockIcon weight="fill" color="white" />
  ) : (
    <ToothIcon weight="fill" color="white" />
  );

  return (
    <EventContextMenu event={props.event}>
      <div
        role="button"
        tabIndex={0}
        aria-pressed={isSelected}
        className={cn(
          'group/badge relative mx-1 flex h-full py-1.5 select-none rounded-md px-1.5 text-xs cursor-pointer transition-colors',
          isLate
            ? 'text-slate-600 border border-slate-300 bg-slate-50 hover:bg-slate-100 dark:text-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800'
            : doctorColor
              ? 'border'
              : 'text-primary border border-primary/15',
          !isLate &&
            !doctorColor &&
            (isSelected ? 'bg-primary-light-active' : 'bg-primary-light'),
          !isLate && !doctorColor && 'hover:bg-primary-light-active/80',
          'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring',
          props.className
        )}
        style={{
          ...props.style,
          ...(!isLate && doctorColor
            ? {
                color: isDark ? lightenHex(doctorColor, 0.4) : doctorColor,
                backgroundColor: isDark
                  ? darkenHex(doctorColor, isSelected ? 0.75 : 0.85)
                  : lightenHex(doctorColor, isSelected ? 0.8 : 0.88),
                borderColor: isDark
                  ? darkenHex(doctorColor, 0.7)
                  : lightenHex(doctorColor, 0.7)
              }
            : {})
        }}
        onKeyDown={handleKeyDown}
        onClick={handleClick}
      >
        <EventHoverActions event={props.event} />
        <div
          ref={contentRef}
          className="flex min-h-0 w-full flex-col gap-0.5 overflow-hidden"
        >
          <div className="flex w-full items-start justify-between gap-x-1">
            <div className="flex-1 flex flex-row gap-x-1.5 items-center min-w-0">
              <TruncateText as="p" className="min-w-fit font-semibold">
                {displayTitle}
              </TruncateText>
              {isMinimal && (
                <>
                  <span className="shrink-0">
                    <TruncateText
                      className={cn(
                        isLate
                          ? 'text-slate-500 dark:text-slate-400'
                          : 'text-text-secondary',
                        (isCompact || isMinimal) && 'min-w-0'
                      )}
                    >
                      {timeLabel}
                    </TruncateText>
                  </span>
                  <span className="min-w-0 shrink">
                    <Badge
                      variant="outline"
                      icon={<UserCircleIcon weight="bold" />}
                      className={cn(
                        (isCompact || isMinimal) && 'max-w-full min-w-0 shrink'
                      )}
                    >
                      <TruncateText>{personBadgeName}</TruncateText>
                    </Badge>
                  </span>
                </>
              )}
            </div>
            <div
              className={cn(
                'size-4.5 shrink-0 rounded-lg flex justify-center items-center',
                isLate ? 'bg-slate-500' : !doctorColor && 'bg-primary/80'
              )}
              style={
                !isLate && doctorColor
                  ? {
                      backgroundColor: isDark
                        ? darkenHex(doctorColor, 0.35)
                        : lightenHex(doctorColor, 0.2)
                    }
                  : undefined
              }
            >
              {topEndIcon}
            </div>
          </div>
          {!isMinimal &&
            (isCompact ? (
              <div className="flex min-w-0 items-center gap-1">
                <TruncateText
                  className={cn(
                    isLate
                      ? 'text-slate-500 dark:text-slate-400'
                      : 'text-text-secondary',
                    (isCompact || isMinimal) && 'min-w-0'
                  )}
                >
                  {timeLabel}
                </TruncateText>
                <Badge
                  variant="outline"
                  icon={<UserCircleIcon weight="bold" />}
                  className={cn(
                    (isCompact || isMinimal) && 'max-w-full min-w-0 shrink'
                  )}
                >
                  <TruncateText>{personBadgeName}</TruncateText>
                </Badge>
              </div>
            ) : (
              <>
                <TruncateText
                  className={cn(
                    isLate
                      ? 'text-slate-500 dark:text-slate-400'
                      : 'text-text-secondary',
                    (isCompact || isMinimal) && 'min-w-0'
                  )}
                >
                  {timeLabel}
                </TruncateText>
                <div className="mt-2">
                  <Badge
                    variant="outline"
                    icon={<UserCircleIcon weight="bold" />}
                    className={cn(
                      (isCompact || isMinimal) && 'max-w-full min-w-0 shrink'
                    )}
                  >
                    <TruncateText>{personBadgeName}</TruncateText>
                  </Badge>
                </div>
              </>
            ))}
        </div>
        {!isReadOnly && (
          <span
            className={cn(
              'pointer-events-none absolute inset-x-2 bottom-0 rounded-b-lg border-b-2 border-dashed opacity-0 group-hover:opacity-100',
              isLate ? 'border-slate-400' : !doctorColor && 'border-primary/50'
            )}
            style={
              !isLate && doctorColor
                ? {
                    borderColor: isDark
                      ? darkenHex(doctorColor, 0.5)
                      : lightenHex(doctorColor, 0.5)
                  }
                : undefined
            }
          />
        )}
      </div>
    </EventContextMenu>
  );
});
