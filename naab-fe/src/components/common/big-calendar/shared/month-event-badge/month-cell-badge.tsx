import type { CSSProperties, KeyboardEvent, MouseEvent } from 'react';
import type { CalendarEvent } from '@/@types/common/big-calendar';
import {
  CheckCircleIcon,
  ClockIcon,
  LockIcon,
  ToothIcon
} from '@phosphor-icons/react';
import { useCalendarContext } from '@/components/common/big-calendar/calendar-context';
import { EventContextMenu } from '@/components/common/big-calendar/shared/event-context-menu';
import { EventHoverActions } from '@/components/common/big-calendar/shared/event-hover-actions';
import {
  getDoctorColorStyles,
  getIconContainerStyle
} from '@/components/common/big-calendar/shared/month-event-badge/color-utils';
import { TruncateText } from '@/components/common/truncate-text';
import { cn } from '@/utils/common/cn';

interface MonthCellBadgeProps {
  event: CalendarEvent;
  displayTitle: string;
  timeLabel: string;
  doctorColor: string | null;
  isLate: boolean;
  isReadOnly: boolean;
  isSelected: boolean;
  isHighlighted: boolean;
  showFocusRing: boolean;
  enableHoverState: boolean;
  className?: string;
  style?: CSSProperties;
  onKeyDown: (e: KeyboardEvent) => void;
  onClick: (e: MouseEvent<HTMLDivElement>) => void;
}

function resolveStatusIcon(
  isReadOnly: boolean,
  patientArrived: boolean,
  isLate: boolean
) {
  if (isReadOnly) {
    return <LockIcon weight="fill" color="white" />;
  }
  if (patientArrived) {
    return <CheckCircleIcon weight="fill" className="size-3 text-white" />;
  }
  if (isLate) {
    return <ClockIcon weight="fill" color="white" />;
  }

  return <ToothIcon weight="fill" color="white" />;
}

function monthCellBadgeClassName(
  props: Pick<
    MonthCellBadgeProps,
    | 'isLate'
    | 'doctorColor'
    | 'isSelected'
    | 'enableHoverState'
    | 'isHighlighted'
    | 'showFocusRing'
    | 'className'
  >
) {
  const hasDoctorColor = Boolean(props.doctorColor);

  return cn(
    'group/badge relative mx-1 flex h-full select-none rounded-md px-2 py-1 text-xs cursor-pointer transition-colors',
    props.isLate
      ? cn(
          'text-slate-600 border border-slate-300 bg-slate-50',
          props.enableHoverState && 'hover:bg-slate-100'
        )
      : hasDoctorColor
        ? 'border'
        : 'text-primary border border-primary/15',
    !props.isLate &&
      !hasDoctorColor &&
      (props.isSelected ? 'bg-primary-light-active' : 'bg-primary-light'),
    !props.isLate &&
      !hasDoctorColor &&
      props.enableHoverState &&
      'hover:bg-primary-light-active/80',
    props.isHighlighted &&
      '!bg-primary/15 ring-2 ring-primary/35 duration-300',
    'focus:outline-none focus-visible:outline-none',
    props.showFocusRing && 'focus-visible:ring-1 focus-visible:ring-ring',
    props.className
  );
}

export function MonthCellBadge(props: MonthCellBadgeProps) {
  const calendar = useCalendarContext();
  const patientArrived = calendar.getEffectivePatientArrived(props.event);
  const isDragging = calendar.activeEventId !== null;
  const hasDoctorColor = Boolean(props.doctorColor);

  return (
    <EventContextMenu event={props.event} isDragging={isDragging}>
      <div
        tabIndex={0}
        className={monthCellBadgeClassName(props)}
        style={{
          ...props.style,
          ...getDoctorColorStyles(props.doctorColor, props.isLate)
        }}
        onKeyDown={props.onKeyDown}
        onClick={props.onClick}
      >
        {props.enableHoverState && <EventHoverActions event={props.event} />}
        <div className="flex min-h-0 w-full flex-col gap-0.5 overflow-hidden">
          <div className="flex items-center justify-between gap-1">
            <TruncateText as="p" className="min-w-0 font-semibold">
              {props.displayTitle}
            </TruncateText>
            <div
              className={cn(
                'size-4.5 shrink-0 rounded-lg flex justify-center items-center',
                props.isLate ? 'bg-slate-500' : !hasDoctorColor && 'bg-primary/80'
              )}
              style={getIconContainerStyle(props.doctorColor, props.isLate)}
            >
              {resolveStatusIcon(
                props.isReadOnly,
                patientArrived,
                props.isLate
              )}
            </div>
          </div>
          <TruncateText
            className={props.isLate ? 'text-slate-500' : 'text-text-secondary'}
          >
            {props.timeLabel}
          </TruncateText>
        </div>
      </div>
    </EventContextMenu>
  );
}
