import {
  type CSSProperties,
  useCallback,
  useEffect,
  useRef,
  useState
} from 'react';

import type { CalendarEvent } from '@/@types/common/big-calendar';
import { ToothIcon, UserCircle } from '@phosphor-icons/react';
import { addMinutes, format, parseISO } from 'date-fns';
import { ar, enUS } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';

import { useCalendarContext } from '../calendar-context';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/utils/common';

interface MonthEventBadgeProps {
  event: CalendarEvent;
  className?: string;
  style?: CSSProperties;
  /** Minutes offset for move preview (affects both start and end time) */
  previewDeltaMinutes?: number;
  /** Minutes offset for resize preview (affects only end time) */
  previewResizeDeltaMinutes?: number;
}

type BadgeLayout = 'full' | 'compact' | 'minimal';

export function MonthEventBadge(props: MonthEventBadgeProps) {
  const { i18n } = useTranslation();
  const calendar = useCalendarContext();

  const locale = i18n.language === 'ar' ? ar : enUS;
  const originalStart = parseISO(props.event.startDate);
  const originalEnd = parseISO(props.event.endDate);

  // Apply preview deltas for real-time time display during drag/resize
  const previewDelta = props.previewDeltaMinutes ?? 0;
  const previewResizeDelta = props.previewResizeDeltaMinutes ?? 0;

  // For move: both start and end shift by the same delta
  // For resize: only end shifts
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
  const [layoutTick, setLayoutTick] = useState(0);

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
    triggerLayoutRecalc();
  }, [
    triggerLayoutRecalc,
    i18n.language,
    props.event.patientName,
    props.event.startDate,
    props.event.endDate
  ]);

  useEffect(() => {
    const element = contentRef.current;
    if (!element) return;
    const observer = new ResizeObserver(() => {
      scheduleLayoutRecalc();
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [scheduleLayoutRecalc]);

  useEffect(() => {
    return () => {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
      }
    };
  }, []);

  useEffect(() => {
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
  }, [layout, layoutTick]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      calendar.onEventPress?.(props.event);
    }
  };

  const handleClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (event.ctrlKey) {
      event.preventDefault();
      calendar.toggleEventSelection(props.event);
      return;
    }
    calendar.clearSelectedEvents();
    calendar.onEventPress?.(props.event);
  };

  const timeLabel = `${format(start, 'h:mm a', { locale })} - ${format(
    end,
    'h:mm a',
    { locale }
  )}`;
  const isCompact = layout === 'compact';
  const isMinimal = layout === 'minimal';

  const timeText = (
    <span
      className={cn(
        'text-text-secondary',
        (isCompact || isMinimal) && 'min-w-0 truncate'
      )}
    >
      {timeLabel}
    </span>
  );

  const showDentistBadge = calendar.view !== 'doctor';
  const dentistBadge = (
    <Badge
      variant="outline"
      icon={<UserCircle weight="bold" />}
      className={cn(
        (isCompact || isMinimal) && 'max-w-full min-w-0 truncate shrink'
      )}
    >
      {props.event.user.name}
    </Badge>
  );

  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={isSelected}
      className={cn(
        'relative mx-1 flex h-full py-1.5 select-none rounded-md px-1.5 text-xs cursor-pointer',
        'text-primary border border-primary/15',
        isSelected ? 'bg-primary-light-active' : 'bg-primary-light',
        'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring',
        props.className
      )}
      style={props.style}
      onKeyDown={handleKeyDown}
      onClick={handleClick}
    >
      <div
        ref={contentRef}
        className="flex min-h-0 w-full flex-col gap-0.5 overflow-hidden"
      >
        <div className="flex w-full items-start gap-x-1">
          <div className="flex-1 flex flex-row gap-x-1.5">
            <p className="min-w-fit truncate font-semibold">
              {props.event.patientName}
            </p>
            {isMinimal && <p className="flex-1 mt-0.5">{timeText}</p>}
          </div>
          <div className="size-4.5 shrink-0 rounded-lg bg-primary/80 flex justify-center items-center">
            <ToothIcon weight="fill" color="white" />
          </div>
        </div>
        {!isMinimal &&
          (isCompact ? (
            <div className="flex min-w-0 items-center gap-1">
              {timeText}
              {showDentistBadge && dentistBadge}
            </div>
          ) : (
            <>
              {timeText}
              {showDentistBadge && <div className="mt-2">{dentistBadge}</div>}
            </>
          ))}
      </div>
      <span className="pointer-events-none absolute inset-x-2 bottom-0 rounded-b border-b-2 border-dashed border-primary/50 opacity-0 group-hover:opacity-100" />
    </div>
  );
}
