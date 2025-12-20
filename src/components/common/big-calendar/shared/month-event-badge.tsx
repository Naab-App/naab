import { cva } from 'class-variance-authority';
import { endOfDay, format, isSameDay, parseISO, startOfDay } from 'date-fns';
import { ar, enUS } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';

import { cn } from '@/utils/common';

import type { CalendarEvent } from '@/@types/common/big-calendar';
import type { VariantProps } from 'class-variance-authority';

import { useCalendarContext } from '../calendar-context';

const eventBadgeVariants = cva(
  'mx-1 flex size-auto h-6.5 select-none items-center justify-between gap-1.5 truncate whitespace-nowrap rounded-md border px-2 text-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring cursor-pointer',
  {
    variants: {
      color: {
        blue: 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-300 [&_.event-dot]:fill-blue-600',
        green:
          'border-green-200 bg-green-50 text-green-700 dark:border-green-800 dark:bg-green-950 dark:text-green-300 [&_.event-dot]:fill-green-600',
        red: 'border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-300 [&_.event-dot]:fill-red-600',
        yellow:
          'border-yellow-200 bg-yellow-50 text-yellow-700 dark:border-yellow-800 dark:bg-yellow-950 dark:text-yellow-300 [&_.event-dot]:fill-yellow-600',
        purple:
          'border-purple-200 bg-purple-50 text-purple-700 dark:border-purple-800 dark:bg-purple-950 dark:text-purple-300 [&_.event-dot]:fill-purple-600',
        orange:
          'border-orange-200 bg-orange-50 text-orange-700 dark:border-orange-800 dark:bg-orange-950 dark:text-orange-300 [&_.event-dot]:fill-orange-600',
        gray: 'border-neutral-200 bg-neutral-50 text-neutral-900 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300 [&_.event-dot]:fill-neutral-600',
        'blue-dot':
          'bg-neutral-50 dark:bg-neutral-900 [&_.event-dot]:fill-blue-600',
        'green-dot':
          'bg-neutral-50 dark:bg-neutral-900 [&_.event-dot]:fill-green-600',
        'red-dot':
          'bg-neutral-50 dark:bg-neutral-900 [&_.event-dot]:fill-red-600',
        'yellow-dot':
          'bg-neutral-50 dark:bg-neutral-900 [&_.event-dot]:fill-yellow-600',
        'purple-dot':
          'bg-neutral-50 dark:bg-neutral-900 [&_.event-dot]:fill-purple-600',
        'orange-dot':
          'bg-neutral-50 dark:bg-neutral-900 [&_.event-dot]:fill-orange-600',
        'gray-dot':
          'bg-neutral-50 dark:bg-neutral-900 [&_.event-dot]:fill-neutral-600'
      },
      multiDayPosition: {
        first:
          'relative z-10 me-0 w-[calc(100%_-_3px)] rounded-e-none border-e-0 [&>span]:me-2.5',
        middle:
          'relative z-10 mx-0 w-[calc(100%_+_1px)] rounded-none border-x-0',
        last: 'ms-0 rounded-s-none border-s-0',
        none: ''
      }
    },
    defaultVariants: {
      color: 'blue-dot'
    }
  }
);

interface MonthEventBadgeProps
  extends Omit<
    VariantProps<typeof eventBadgeVariants>,
    'color' | 'multiDayPosition'
  > {
  event: CalendarEvent;
  cellDate: Date;
  eventCurrentDay?: number;
  eventTotalDays?: number;
  className?: string;
  position?: 'first' | 'middle' | 'last' | 'none';
}

export function MonthEventBadge(props: MonthEventBadgeProps) {
  const { i18n } = useTranslation();
  const calendar = useCalendarContext();

  const locale = i18n.language === 'ar' ? ar : enUS;
  const itemStart = startOfDay(parseISO(props.event.startDate));
  const itemEnd = endOfDay(parseISO(props.event.endDate));

  if (props.cellDate < itemStart || props.cellDate > itemEnd) return null;

  let position: 'first' | 'middle' | 'last' | 'none' | undefined;

  if (props.position) {
    position = props.position;
  } else if (props.eventCurrentDay && props.eventTotalDays) {
    position = 'none';
  } else if (isSameDay(itemStart, itemEnd)) {
    position = 'none';
  } else if (isSameDay(props.cellDate, itemStart)) {
    position = 'first';
  } else if (isSameDay(props.cellDate, itemEnd)) {
    position = 'last';
  } else {
    position = 'middle';
  }

  const renderBadgeText = ['first', 'none'].includes(position);

  const color = (
    calendar.badgeVariant === 'dot'
      ? `${props.event.color}-dot`
      : props.event.color
  ) as VariantProps<typeof eventBadgeVariants>['color'];

  const eventBadgeClasses = cn(
    eventBadgeVariants({ color, multiDayPosition: position }),
    props.className
  );

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      calendar.onEventPress?.(props.event);
    }
  };

  const handleClick = () => {
    calendar.onEventPress?.(props.event);
  };

  return (
    <div
      role="button"
      tabIndex={0}
      className={eventBadgeClasses}
      onKeyDown={handleKeyDown}
      onClick={handleClick}
    >
      <div className="flex items-center gap-1.5 truncate">
        {!['middle', 'last'].includes(position) &&
          ['mixed', 'dot'].includes(calendar.badgeVariant) && (
            <svg
              width="8"
              height="8"
              viewBox="0 0 8 8"
              className="event-dot shrink-0"
            >
              <circle cx="4" cy="4" r="4" />
            </svg>
          )}
        {renderBadgeText && (
          <p className="flex-1 truncate font-semibold">
            {props.eventCurrentDay && (
              <span className="text-xs">
                Day {props.eventCurrentDay} of {props.eventTotalDays} •{' '}
              </span>
            )}
            {props.event.title}
          </p>
        )}
      </div>
      {renderBadgeText && (
        <span>{format(new Date(props.event.startDate), 'h:mm a', { locale })}</span>
      )}
    </div>
  );
}

