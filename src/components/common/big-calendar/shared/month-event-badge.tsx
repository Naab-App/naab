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
import { addMinutes, parseISO } from 'date-fns';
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
  showPersonBadge?: boolean;
  showDragHoverIndicator?: boolean;
  showFocusRing?: boolean;
  previewDeltaMinutes?: number;
  previewResizeDeltaMinutes?: number;
  previewResizeTopDeltaMinutes?: number;
}

type BadgeHeightTier = 'tiny' | 'small' | 'medium' | 'large';
type BadgeLayout = 'full' | 'compact' | 'minimal';

function resolveBadgeHeightTier(height: number): BadgeHeightTier {
  if (height <= 24) return 'tiny';
  if (height <= 34) return 'small';
  if (height <= 58) return 'medium';

  return 'large';
}

function resolveBadgeLayout(params: {
  height: number;
  width: number;
  showPersonBadge: boolean;
  heightTier: BadgeHeightTier;
}): BadgeLayout {
  if (params.height <= 0 || params.width <= 0) {
    if (params.heightTier === 'large') {
      return 'full';
    }
    if (params.heightTier === 'medium') {
      return params.showPersonBadge ? 'compact' : 'full';
    }

    return 'minimal';
  }

  if (params.heightTier === 'tiny') {
    return 'minimal';
  }

  const minFullHeight = params.showPersonBadge ? 64 : 42;
  const minCompactHeight = params.showPersonBadge ? 34 : 28;
  const minFullWidth = params.showPersonBadge ? 128 : 84;
  const minCompactWidth = params.showPersonBadge ? 96 : 72;

  if (params.height >= minFullHeight && params.width >= minFullWidth) {
    return 'full';
  }

  if (params.height >= minCompactHeight && params.width >= minCompactWidth) {
    return 'compact';
  }

  return 'minimal';
}

export const MonthEventBadge = memo(function MonthEventBadge(
  props: MonthEventBadgeProps
) {
  const { t, i18n } = useTranslation();
  const calendar = useCalendarContext();
  const theme = useTheme();

  const isDark = theme.resolvedTheme === 'dark';
  const isDragging = calendar.activeEventId !== null;
  const variant = props.variant ?? 'default';
  const showFocusRing = props.showFocusRing ?? true;
  const locale = i18n.language === 'ar' ? 'ar-EG' : 'en-US';
  const originalStart = parseISO(props.event.startDate);
  const originalEnd = parseISO(props.event.endDate);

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

  const isSelected = calendar.isEventSelected(props.event.id);
  const badgeRef = useRef<HTMLDivElement>(null);
  const [heightTier, setHeightTier] = useState<BadgeHeightTier>('large');
  const [badgeSize, setBadgeSize] = useState({ height: 0, width: 0 });

  const isDraggingRef = useRef(isDragging);
  const wasDraggingRef = useRef(isDragging);
  isDraggingRef.current = isDragging;

  const measureTierFromRef = useCallback(() => {
    const element = badgeRef.current;
    if (!element) return;
    const height = element.clientHeight;
    const width = element.clientWidth;
    const nextTier = resolveBadgeHeightTier(height);
    setHeightTier((prev) => (prev === nextTier ? prev : nextTier));
    setBadgeSize((prev) =>
      prev.height === height && prev.width === width ? prev : { height, width }
    );
  }, []);

  useEffect(() => {
    if (variant === 'month-cell') return;
    const element = badgeRef.current;
    if (!element) return;

    measureTierFromRef();

    const observer = new ResizeObserver(() => {
      if (isDraggingRef.current) return;
      measureTierFromRef();
    });
    observer.observe(element);

    return () => observer.disconnect();
  }, [props.event.id, variant, measureTierFromRef]);

  useEffect(() => {
    if (wasDraggingRef.current && !isDragging && variant !== 'month-cell') {
      measureTierFromRef();
    }
    wasDraggingRef.current = isDragging;
  }, [isDragging, variant, measureTierFromRef]);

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
  const compactTimeLabel = `${formatTimeInTimeZone(
    start,
    calendar.timeZone,
    locale
  )}-${formatTimeInTimeZone(end, calendar.timeZone, locale)}`;

  const isLate = props.event.isLate ?? false;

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
            'focus:outline-none focus-visible:outline-none',
            showFocusRing && 'focus-visible:ring-1 focus-visible:ring-ring',
            props.className
          )}
          style={{
            ...props.style,
            ...(!isLate && doctorColor
              ? {
                  color: isDark ? lightenHex(doctorColor, 0.4) : doctorColor,
                  backgroundColor: isDark
                    ? darkenHex(doctorColor, 0.85)
                    : lightenHex(doctorColor, 0.88),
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

  const showPersonBadge = props.showPersonBadge ?? calendar.view !== 'doctor';
  const layout = resolveBadgeLayout({
    height: badgeSize.height,
    width: badgeSize.width,
    showPersonBadge,
    heightTier
  });
  const isCondensedLayout = layout !== 'full';
  const isVerySmall = heightTier === 'tiny';
  const isSmall = heightTier === 'small';
  const isMedium = heightTier === 'medium';

  const rootSpacingClass = isVerySmall
    ? 'px-1 py-0.5'
    : isSmall
      ? 'px-1 py-0.5'
      : isMedium
        ? 'px-1.25 py-0.75'
        : 'px-1.5 py-1';
  const rootTextClass = isVerySmall
    ? 'text-[9px]'
    : isSmall
      ? 'text-[10px]'
      : isMedium
        ? 'text-xs'
        : 'text-sm';
  const contentGapClass = heightTier === 'large' ? 'gap-0.5' : 'gap-0.25';
  const condensedRowGapClass = isVerySmall
    ? 'gap-0.5'
    : isSmall
      ? 'gap-[3px]'
      : 'gap-1';
  const condensedPersonBadgeMaxWidthClass = isVerySmall
    ? 'max-w-[72px]'
    : isSmall
      ? 'max-w-[92px]'
      : 'max-w-[120px]';
  const titleTextClass = isVerySmall
    ? 'text-[9px] leading-[11px] font-semibold tracking-tight'
    : isSmall
      ? 'text-[10px] leading-[12px] font-semibold'
      : isMedium
        ? 'text-[11px] leading-[14px] font-semibold'
        : 'text-sm leading-[18px] font-semibold';
  const metaTextClass = isVerySmall
    ? 'text-[8px] leading-[10px] font-medium'
    : isSmall
      ? 'text-[9px] leading-[11px] font-medium'
      : isMedium
        ? 'text-[10px] leading-[13px]'
        : 'text-xs leading-[16px]';
  const iconContainerClass = isVerySmall
    ? 'size-3.5 rounded-md'
    : isSmall
      ? 'size-4 rounded-md'
      : 'size-4.5 rounded-lg';
  const iconClass = isVerySmall ? 'size-2.5' : isSmall ? 'size-3' : 'size-3.5';
  const personBadgeClass = isVerySmall
    ? 'h-3.5 px-1 text-[8px] gap-0.5 [&>svg]:size-2 [&>svg]:shrink-0'
    : isSmall
      ? 'h-4 px-1 text-[9px] gap-0.5 [&>svg]:size-2 [&>svg]:shrink-0'
      : isMedium
        ? 'h-4.5 px-1.5 text-[10px] gap-0.5 [&>svg]:size-2.5 [&>svg]:shrink-0'
        : 'h-5 px-1.5 text-sm gap-1 [&>svg]:size-3 [&>svg]:shrink-0';
  const secondaryTextColorClass = isLate
    ? 'text-slate-500 dark:text-slate-400'
    : 'text-text-secondary';

  const showDragHoverIndicator = props.showDragHoverIndicator ?? true;

  const topEndIcon = isReadOnly ? (
    <LockIcon weight="fill" color="white" className={iconClass} />
  ) : isLate ? (
    <ClockIcon weight="fill" color="white" className={iconClass} />
  ) : (
    <ToothIcon weight="fill" color="white" className={iconClass} />
  );

  return (
    <EventContextMenu event={props.event}>
      <div
        ref={badgeRef}
        role="button"
        tabIndex={0}
        aria-pressed={isSelected}
        className={cn(
          'group/badge relative mx-1 flex h-full select-none rounded-md cursor-pointer transition-colors',
          rootSpacingClass,
          rootTextClass,
          isLate
            ? 'text-slate-600 border border-slate-300 bg-slate-50 hover:bg-slate-100 dark:text-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800'
            : doctorColor
              ? 'border'
              : 'text-primary border border-primary/15',
          !isLate &&
            !doctorColor &&
            (isSelected ? 'bg-primary-light-active' : 'bg-primary-light'),
          !isLate && !doctorColor && 'hover:bg-primary-light-active/80',
          'focus:outline-none focus-visible:outline-none',
          showFocusRing && 'focus-visible:ring-1 focus-visible:ring-ring',
          props.className
        )}
        style={{
          ...props.style,
          ...(!isLate && doctorColor
            ? {
                color: isDark ? lightenHex(doctorColor, 0.4) : doctorColor,
                backgroundColor: isDark
                  ? darkenHex(doctorColor, 0.85)
                  : lightenHex(doctorColor, 0.88),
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
          className={cn(
            'flex min-h-0 w-full overflow-hidden',
            isCondensedLayout
              ? 'items-start justify-start'
              : cn('flex-col', contentGapClass)
          )}
        >
          {isCondensedLayout ? (
            <div
              className={cn(
                'flex min-h-0 w-full self-start items-center',
                condensedRowGapClass
              )}
            >
              <TruncateText
                as="p"
                className={cn('min-w-0 shrink', titleTextClass)}
              >
                {displayTitle}
              </TruncateText>
              <span
                className={cn(
                  'shrink-0 whitespace-nowrap',
                  secondaryTextColorClass,
                  metaTextClass
                )}
              >
                {compactTimeLabel}
              </span>
              {showPersonBadge && (
                <Badge
                  variant="outline"
                  icon={<UserCircleIcon weight="bold" />}
                  className={cn(
                    'min-w-0 shrink justify-start',
                    condensedPersonBadgeMaxWidthClass,
                    personBadgeClass
                  )}
                >
                  <TruncateText className="min-w-0">
                    {personBadgeName}
                  </TruncateText>
                </Badge>
              )}
              <div
                className={cn(
                  'ms-auto shrink-0 rounded-lg flex items-center justify-center',
                  iconContainerClass,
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
          ) : (
            <>
              <div className="flex w-full items-start justify-between gap-x-1">
                <div className="flex min-w-0 flex-1 items-center gap-1">
                  <TruncateText
                    as="p"
                    className={cn('min-w-0 shrink', titleTextClass)}
                  >
                    {displayTitle}
                  </TruncateText>
                </div>
                <div
                  className={cn(
                    'shrink-0 rounded-lg flex items-center justify-center',
                    iconContainerClass,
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
              <TruncateText
                className={cn(
                  'min-w-0',
                  secondaryTextColorClass,
                  metaTextClass
                )}
              >
                {timeLabel}
              </TruncateText>
              {showPersonBadge && (
                <div className={cn(heightTier === 'large' ? 'mt-2' : 'mt-1')}>
                  <Badge
                    variant="outline"
                    icon={<UserCircleIcon weight="bold" />}
                    className={cn(
                      'max-w-full min-w-0 shrink',
                      personBadgeClass
                    )}
                  >
                    <TruncateText className="min-w-0">
                      {personBadgeName}
                    </TruncateText>
                  </Badge>
                </div>
              )}
            </>
          )}
        </div>
        {!isReadOnly && showDragHoverIndicator && (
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
