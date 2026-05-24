import {
  type CSSProperties,
  useCallback,
  useEffect,
  useLayoutEffect,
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
  type BadgeLayoutSize,
  getBadgeSizeClasses,
  resolveBadgeHeightTier,
  resolveBadgeLayout
} from '@/components/common/big-calendar/shared/month-event-badge/badge-layout-utils';
import {
  getDoctorColorStyles,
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

  isLate: boolean;

  isReadOnly: boolean;

  isSelected: boolean;

  isHighlighted: boolean;

  showFocusRing: boolean;

  enableHoverState: boolean;

  showPersonBadge: boolean;

  layoutSize?: BadgeLayoutSize | null;

  className?: string;

  style?: CSSProperties;

  onKeyDown: (e: React.KeyboardEvent) => void;

  onClick: (e: React.MouseEvent<HTMLDivElement>) => void;
}

export function DefaultEventBadge(props: DefaultEventBadgeProps) {
  const calendar = useCalendarContext();

  const pixelsPerHour = calendar.pixelsPerHour;

  const badgeRef = useRef<HTMLDivElement>(null);

  const hasControlledLayout =
    props.layoutSize !== undefined &&
    props.layoutSize !== null &&
    props.layoutSize.height > 0;

  const [measuredSize, setMeasuredSize] = useState<BadgeLayoutSize>({
    height: 0,

    width: 0
  });

  const applyMeasuredSize = useCallback((height: number, width: number) => {
    if (height <= 0 || width <= 0) return;

    setMeasuredSize((previous) =>
      previous.height === height && previous.width === width
        ? previous
        : { height, width }
    );
  }, []);

  const measureFromRef = useCallback(() => {
    const element = badgeRef.current;

    if (!element) return;

    applyMeasuredSize(element.clientHeight, element.clientWidth);
  }, [applyMeasuredSize]);

  useLayoutEffect(() => {
    if (hasControlledLayout) return;

    measureFromRef();
  }, [hasControlledLayout, measureFromRef, pixelsPerHour]);

  useEffect(() => {
    if (hasControlledLayout) return;

    const element = badgeRef.current;

    if (!element) return;

    measureFromRef();

    const observer = new ResizeObserver(() => {
      measureFromRef();
    });

    observer.observe(element);

    return () => observer.disconnect();
  }, [hasControlledLayout, measureFromRef, props.event.id]);

  const badgeSize = hasControlledLayout ? props.layoutSize! : measuredSize;

  const heightTier = resolveBadgeHeightTier(badgeSize.height);

  const layout = resolveBadgeLayout({
    height: badgeSize.height,

    width: badgeSize.width,

    showPersonBadge: props.showPersonBadge,

    heightTier
  });

  const isCondensedLayout = layout !== 'full';

  const classes = getBadgeSizeClasses(heightTier);

  const patientArrived = calendar.getEffectivePatientArrived(props.event);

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

    props.isLate
  );

  return (
    <EventContextMenu event={props.event}>
      <div
        ref={badgeRef}
        role="button"
        tabIndex={0}
        className={cn(
          'group/badge relative mx-1 flex h-full min-h-0 select-none rounded-md cursor-pointer transition-colors',

          classes.rootSpacing,

          classes.rootText,

          props.isLate
            ? cn(
                'text-slate-600 border border-slate-300 bg-slate-50',

                props.enableHoverState && 'hover:bg-slate-100'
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

          ...getDoctorColorStyles(props.doctorColor, props.isLate)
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
              <div
                className={cn(
                  'flex min-w-0 flex-1 items-center',

                  classes.condensedRowGap
                )}
              >
                <TruncateText
                  as="p"
                  className={cn('shrink', classes.titleText)}
                >
                  {props.displayTitle}
                </TruncateText>
                <span
                  className={cn(
                    'shrink-0 whitespace-nowrap',

                    props.isLate ? 'text-slate-500' : 'text-text-secondary',

                    classes.metaText
                  )}
                >
                  {props.compactTimeLabel}
                </span>
              </div>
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
                  <TruncateText>{props.personBadgeName}</TruncateText>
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
                  <TruncateText as="p" className={cn(classes.titleText)}>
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
                  props.isLate ? 'text-slate-500' : 'text-text-secondary',

                  classes.metaText
                )}
              >
                {props.timeLabel}
              </TruncateText>
              {props.showPersonBadge && (
                <div className={heightTier === 'full' ? 'mt-2' : 'mt-1'}>
                  <Badge
                    variant="outline"
                    icon={<UserCircleIcon weight="bold" />}
                    className={cn(
                      'max-w-full min-w-0 shrink',

                      classes.personBadge
                    )}
                  >
                    <TruncateText>{props.personBadgeName}</TruncateText>
                  </Badge>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </EventContextMenu>
  );
}
