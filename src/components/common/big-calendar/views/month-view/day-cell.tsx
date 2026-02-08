import { useCallback, useMemo } from 'react';

import type { CalendarCell, CalendarEvent } from '@/@types/common/big-calendar';
import { PlusIcon } from '@phosphor-icons/react';
import { isToday } from 'date-fns';
import { useTranslation } from 'react-i18next';

import { useCalendarContext } from '../../calendar-context';
import { EventBullet } from '../../shared/event-bullet';
import { MonthEventBadge } from '../../shared/month-event-badge';
import { cn } from '@/utils/common';
import { getMonthCellEvents } from '@/utils/common/big-calendar';

interface DayCellProps {
  cell: CalendarCell;
  events: CalendarEvent[];
  isFirstColumn: boolean;
}

const MAX_VISIBLE_EVENTS = 1;

export function DayCell(props: DayCellProps) {
  const { t } = useTranslation();
  const calendar = useCalendarContext();

  const { day, currentMonth, date } = props.cell;

  const cellEvents = useMemo(
    () => getMonthCellEvents(date, props.events),
    [date, props.events]
  );

  const canAddAppointment =
    Boolean(calendar.onTimeSlotPress) && (calendar.patientsCount ?? 0) > 0;

  const handleAddAppointment = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (!calendar.onTimeSlotPress) return;
      calendar.onTimeSlotPress(date, 0, 0);
    },
    [calendar, date]
  );

  const handleCellClick = useCallback(() => {
    if (!canAddAppointment) return;
    if (!calendar.onTimeSlotPress) return;
    calendar.onTimeSlotPress(date, 0, 0);
  }, [canAddAppointment, calendar, date]);

  const handleNavigateToDay = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      calendar.setSelectedDate(date);
      calendar.setRangeDays(1);
      calendar.setView('range');
    },
    [calendar, date]
  );

  const hiddenEventsCount = Math.max(0, cellEvents.length - MAX_VISIBLE_EVENTS);

  return (
    <div
      role={canAddAppointment ? 'button' : undefined}
      tabIndex={canAddAppointment ? -1 : undefined}
      onClick={handleCellClick}
      className={cn(
        'group relative flex h-[139px] flex-col gap-1 border-s border-t py-1.5 lg:pb-2 lg:pt-1',
        props.isFirstColumn && 'border-s-0',
        canAddAppointment && 'cursor-pointer transition-colors hover:bg-accent/40'
      )}
    >
      <button
        onClick={handleNavigateToDay}
        className={cn(
          'relative z-10 flex size-6 translate-x-1 items-center justify-center rounded-full text-xs font-semibold hover:bg-accent focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring lg:px-2 rtl:-translate-x-1',
          !currentMonth && 'opacity-20',
          isToday(date) &&
          'bg-primary font-bold text-primary-foreground hover:bg-primary'
        )}
      >
        {day}
      </button>
      {canAddAppointment && (
        <button
          type="button"
          onClick={handleAddAppointment}
          aria-label={t('bigCalendar.addAppointment')}
          className={cn(
            'absolute top-1 end-1 z-10 hidden items-center gap-1 rounded-md px-1.5 py-1 text-xs font-medium text-muted-foreground opacity-0 pointer-events-none transition-opacity 2xl:flex',
            'group-hover:opacity-100 group-hover:pointer-events-auto',
            'focus-visible:opacity-100 focus-visible:pointer-events-auto focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring',
            !currentMonth && 'group-hover:opacity-60'
          )}
        >
          <PlusIcon className="size-3.5" weight="bold" />
          <span className="hidden sm:inline">
            {t('bigCalendar.addAppointment')}
          </span>
        </button>
      )}
      <div
        className={cn(
          'flex h-6 gap-1 px-2 lg:flex-1 lg:flex-col lg:gap-2 lg:px-0',
          !currentMonth && 'opacity-50'
        )}
      >
        {Array.from({ length: MAX_VISIBLE_EVENTS }).map((_, position) => {
          const event = cellEvents.find((e) => e.position === position);
          const eventKey = event
            ? `event-${event.id}-${position}`
            : `empty-${position}`;
          return (
            <div key={eventKey} className="lg:flex-1">
              {event && (
                <>
                  <EventBullet className="lg:hidden" color={event.color} />
                  <MonthEventBadge
                    className="hidden lg:flex"
                    event={event}
                    variant="month-cell"
                  />
                </>
              )}
            </div>
          );
        })}
      </div>
      {hiddenEventsCount > 0 && (
        <button
          type="button"
          onClick={handleNavigateToDay}
          className={cn(
            'relative z-10 h-4.5 w-full px-1.5 text-start text-xs font-semibold text-muted-foreground rounded hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring',
            !currentMonth && 'opacity-50'
          )}
        >
          <span className="sm:hidden">+{hiddenEventsCount}</span>
          <span className="hidden sm:inline">
            {t('bigCalendar.monthView.more', { count: hiddenEventsCount })}
          </span>
        </button>
      )}
    </div>
  );
}
