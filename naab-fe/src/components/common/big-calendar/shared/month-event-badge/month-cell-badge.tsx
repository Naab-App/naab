import type { CSSProperties } from 'react';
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
  isDark: boolean;
  isLate: boolean;
  isReadOnly: boolean;
  isSelected: boolean;
  isHighlighted: boolean;
  showFocusRing: boolean;
  enableHoverState: boolean;
  className?: string;
  style?: CSSProperties;
  onKeyDown: (e: React.KeyboardEvent) => void;
  onClick: (e: React.MouseEvent<HTMLDivElement>) => void;
}

export function MonthCellBadge(props: MonthCellBadgeProps) {
  const calendar = useCalendarContext();
  const isDragging = calendar.activeEventId !== null;
  const patientArrived = !!calendar.getEffectivePatientArrivedAtIso(
    props.event
  );

  const monthCellIcon = props.isReadOnly ? (
    <LockIcon weight="fill" color="white" />
  ) : patientArrived ? (
    <CheckCircleIcon weight="fill" className="size-3 text-white" />
  ) : props.isLate ? (
    <ClockIcon weight="fill" color="white" />
  ) : (
    <ToothIcon weight="fill" color="white" />
  );

  const monthCellIconContainerClass = props.isLate
    ? 'bg-slate-500'
    : !props.doctorColor && 'bg-primary/80';

  const monthCellIconContainerStyle = getIconContainerStyle(
    props.doctorColor,
    props.isLate,
    props.isDark
  );

  return (
    <EventContextMenu event={props.event} isDragging={isDragging}>
      <div
        role="button"
        tabIndex={0}
        className={cn(
          'group/badge relative mx-1 flex h-full select-none rounded-md px-2 py-1 text-xs cursor-pointer transition-colors',
          props.isLate
            ? cn(
                'text-slate-600 border border-slate-300 bg-slate-50 transition-colors dark:text-slate-300 dark:border-slate-700 dark:bg-slate-900',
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
        <div className="flex min-h-0 w-full flex-col gap-0.5 overflow-hidden">
          <div className="flex items-center justify-between gap-1">
            <TruncateText as="p" className="min-w-0 font-semibold">
              {props.displayTitle}
            </TruncateText>
            <div
              className={cn(
                'size-4.5 shrink-0 rounded-lg flex justify-center items-center',
                monthCellIconContainerClass
              )}
              style={monthCellIconContainerStyle}
            >
              {monthCellIcon}
            </div>
          </div>
          <TruncateText
            className={cn(
              props.isLate
                ? 'text-slate-500 dark:text-slate-400'
                : 'text-text-secondary'
            )}
          >
            {props.timeLabel}
          </TruncateText>
        </div>
      </div>
    </EventContextMenu>
  );
}
