import {
  type CSSProperties,
  useCallback,
  useEffect,
  useRef,
  useState
} from 'react';
import type { CalendarEvent } from '@/@types/common/big-calendar';
import {
  CheckCircleIcon,
  ClockIcon,
  LockIcon,
  ToothIcon,
  UserCircleIcon
} from '@phosphor-icons/react';
import { useCalendarContext } from '@/components/common/big-calendar/calendar-context';
import { EventContextMenu } from '@/components/common/big-calendar/shared/event-context-menu';
import { EventHoverActions } from '@/components/common/big-calendar/shared/event-hover-actions';
import {
  type BadgeHeightTier,
  getBadgeSizeClasses,
  resolveBadgeHeightTier,
  resolveBadgeLayout
} from '@/components/common/big-calendar/shared/month-event-badge/badge-layout-utils';
import {
  getDoctorColorStyles,
  getDragIndicatorStyle,
  getIconContainerStyle
} from '@/components/common/big-calendar/shared/month-event-badge/color-utils';
import { TruncateText } from '@/components/common/truncate-text';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/utils/common/cn';

interface DefaultEventBadgeProps {
  event: CalendarEvent;
  displayTitle: string;
  timeLabel: string;
  compactTimeLabel: string;
  personBadgeName: string;
  doctorColor: string | null;
  isDark: boolean;
  isLate: boolean;
  isReadOnly: boolean;
  isSelected: boolean;
  isHighlighted: boolean;
  showFocusRing: boolean;
  enableHoverState: boolean;
  showPersonBadge: boolean;
  showDragHoverIndicator: boolean;
  className?: string;
  style?: CSSProperties;
  onKeyDown: (e: React.KeyboardEvent) => void;
  onClick: (e: React.MouseEvent<HTMLDivElement>) => void;
}

export function DefaultEventBadge(props: DefaultEventBadgeProps) {
  const calendar = useCalendarContext();
  const isDragging = calendar.activeEventId !== null;
  const isZooming = calendar.isZooming;
  const badgeRef = useRef<HTMLDivElement>(null);
  const [heightTier, setHeightTier] = useState<BadgeHeightTier>('large');
  const [badgeSize, setBadgeSize] = useState({ height: 0, width: 0 });

  const isDraggingRef = useRef(isDragging);
  const wasDraggingRef = useRef(isDragging);
  const isZoomingRef = useRef(isZooming);
  const wasZoomingRef = useRef(isZooming);
  isDraggingRef.current = isDragging;
  isZoomingRef.current = isZooming;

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
    const element = badgeRef.current;
    if (!element) return;

    measureTierFromRef();

    const observer = new ResizeObserver(() => {
      if (isDraggingRef.current) return;
      if (isZoomingRef.current) return;
      measureTierFromRef();
    });
    observer.observe(element);

    return () => observer.disconnect();
  }, [props.event.id, measureTierFromRef]);

  useEffect(() => {
    if (wasDraggingRef.current && !isDragging) {
      measureTierFromRef();
    }
    wasDraggingRef.current = isDragging;
  }, [isDragging, measureTierFromRef]);

  useEffect(() => {
    if (wasZoomingRef.current && !isZooming) {
      measureTierFromRef();
    }
    wasZoomingRef.current = isZooming;
  }, [isZooming, measureTierFromRef]);

  const layout = resolveBadgeLayout({
    height: badgeSize.height,
    width: badgeSize.width,
    showPersonBadge: props.showPersonBadge,
    heightTier
  });
  const isCondensedLayout = layout !== 'full';
  const classes = getBadgeSizeClasses(heightTier);
  const patientArrived = !!calendar.getEffectivePatientArrivedAtIso(
    props.event
  );

  const topEndIcon = props.isReadOnly ? (
    <LockIcon weight="fill" color="white" className={classes.icon} />
  ) : patientArrived ? (
    <CheckCircleIcon weight="fill" className={cn(classes.icon, 'text-white')} />
  ) : props.isLate ? (
    <ClockIcon weight="fill" color="white" className={classes.icon} />
  ) : (
    <ToothIcon weight="fill" color="white" className={classes.icon} />
  );

  const endIconContainerClass = props.isLate
    ? 'bg-slate-500'
    : !props.doctorColor && 'bg-primary/80';

  const endIconContainerStyle = getIconContainerStyle(
    props.doctorColor,
    props.isLate,
    props.isDark
  );

  return (
    <EventContextMenu event={props.event}>
      <div
        ref={badgeRef}
        role="button"
        tabIndex={0}
        className={cn(
          'group/badge relative mx-1 flex h-full select-none rounded-md cursor-pointer transition-colors',
          classes.rootSpacing,
          classes.rootText,
          props.isLate
            ? cn(
                'text-slate-600 border border-slate-300 bg-slate-50 dark:text-slate-300 dark:border-slate-700 dark:bg-slate-900',
                props.enableHoverState &&
                  'hover:bg-slate-100 dark:hover:bg-slate-800'
              )
            : props.doctorColor
              ? 'border'
              : 'text-primary border border-primary/15',
          !props.isLate &&
            !props.doctorColor &&
            (props.isSelected ? 'bg-primary-light-active' : 'bg-primary-light'),
          !props.isLate &&
            !props.doctorColor &&
            props.enableHoverState &&
            'hover:bg-primary-light-active/80',
          props.isHighlighted &&
            '!bg-primary/15 ring-2 ring-primary/35 transition-colors duration-300',
          'focus:outline-none focus-visible:outline-none',
          props.showFocusRing && 'focus-visible:ring-1 focus-visible:ring-ring',
          props.className
        )}
        style={{
          ...props.style,
          ...getDoctorColorStyles(props.doctorColor, props.isLate, props.isDark)
        }}
        onKeyDown={props.onKeyDown}
        onClick={props.onClick}
      >
        {props.enableHoverState && <EventHoverActions event={props.event} />}
        <div
          className={cn(
            'flex min-h-0 w-full overflow-hidden',
            isCondensedLayout
              ? 'items-start justify-start'
              : cn('flex-col', classes.contentGap)
          )}
        >
          {isCondensedLayout ? (
            <div
              className={cn(
                'flex min-h-0 w-full self-start items-center',
                classes.condensedRowGap
              )}
            >
              <TruncateText
                as="p"
                className={cn('min-w-0 shrink', classes.titleText)}
              >
                {props.displayTitle}
              </TruncateText>
              <span
                className={cn(
                  'shrink-0 whitespace-nowrap',
                  props.isLate
                    ? 'text-slate-500 dark:text-slate-400'
                    : 'text-text-secondary',
                  classes.metaText
                )}
              >
                {props.compactTimeLabel}
              </span>
              {props.showPersonBadge && (
                <Badge
                  variant="outline"
                  icon={<UserCircleIcon weight="bold" />}
                  className={cn(
                    'min-w-0 shrink justify-start',
                    classes.condensedPersonBadgeMaxWidth,
                    classes.personBadge
                  )}
                >
                  <TruncateText className="min-w-0">
                    {props.personBadgeName}
                  </TruncateText>
                </Badge>
              )}
              <div
                className={cn(
                  'ms-auto shrink-0 rounded-lg flex items-center justify-center',
                  classes.iconContainer,
                  endIconContainerClass
                )}
                style={endIconContainerStyle}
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
                    className={cn('min-w-0 shrink', classes.titleText)}
                  >
                    {props.displayTitle}
                  </TruncateText>
                </div>
                <div
                  className={cn(
                    'shrink-0 rounded-lg flex items-center justify-center',
                    classes.iconContainer,
                    endIconContainerClass
                  )}
                  style={endIconContainerStyle}
                >
                  {topEndIcon}
                </div>
              </div>
              <TruncateText
                className={cn(
                  'min-w-0',
                  props.isLate
                    ? 'text-slate-500 dark:text-slate-400'
                    : 'text-text-secondary',
                  classes.metaText
                )}
              >
                {props.timeLabel}
              </TruncateText>
              {props.showPersonBadge && (
                <div className={heightTier === 'large' ? 'mt-2' : 'mt-1'}>
                  <Badge
                    variant="outline"
                    icon={<UserCircleIcon weight="bold" />}
                    className={cn(
                      'max-w-full min-w-0 shrink',
                      classes.personBadge
                    )}
                  >
                    <TruncateText className="min-w-0">
                      {props.personBadgeName}
                    </TruncateText>
                  </Badge>
                </div>
              )}
            </>
          )}
        </div>
        {!props.isReadOnly && props.showDragHoverIndicator && (
          <span
            className={cn(
              'pointer-events-none absolute inset-x-2 bottom-0 rounded-b-lg border-b-2 border-dashed opacity-0 group-hover:opacity-100',
              props.isLate
                ? 'border-slate-400'
                : !props.doctorColor && 'border-primary/50'
            )}
            style={getDragIndicatorStyle(
              props.doctorColor,
              props.isLate,
              props.isDark
            )}
          />
        )}
      </div>
    </EventContextMenu>
  );
}
