import { memo, useCallback, useMemo } from 'react';
import type {
  CalendarCell,
  CalendarEventWithPosition
} from '@/@types/common/big-calendar';
import { useTranslation } from 'react-i18next';
import { AddVisitIcon } from '@/components/common/big-calendar/shared/add-visit-icon';
import { EventBullet } from '@/components/common/big-calendar/shared/event-bullet';
import { MonthEventBadge } from '@/components/common/big-calendar/shared/month-event-badge';
import { cn } from '@/utils/common/cn';
import {
  createDateInTimeZone,
  getDateKeyFromDate
} from '@/utils/common/time-zone';

interface DayCellProps {
  cell: CalendarCell;
  events: CalendarEventWithPosition[];
  isFirstColumn: boolean;
  todayKey: string;
  timeZone: string;
  patientsCount: number;
  onTimeSlotPress?: (date: Date, hour: number, minute: number) => void;
  onNavigateToDay: (date: Date) => void;
}

const MAX_VISIBLE_EVENTS = 1;

function areDayCellPropsEqual(previous: DayCellProps, next: DayCellProps) {
  return (
    previous.cell === next.cell &&
    previous.events === next.events &&
    previous.isFirstColumn === next.isFirstColumn &&
    previous.todayKey === next.todayKey &&
    previous.timeZone === next.timeZone &&
    previous.patientsCount === next.patientsCount &&
    previous.onTimeSlotPress === next.onTimeSlotPress &&
    previous.onNavigateToDay === next.onNavigateToDay
  );
}

export const DayCell = memo(function DayCell(props: DayCellProps) {
  const { t } = useTranslation();

  const { day, currentMonth, date } = props.cell;

  const isTodayCell = useMemo(
    () => getDateKeyFromDate(date) === props.todayKey,
    [date, props.todayKey]
  );

  const canAddVisit = Boolean(props.onTimeSlotPress) && props.patientsCount > 0;

  const triggerCreateVisit = useCallback(() => {
    if (!props.onTimeSlotPress) return;
    const selectedInstant = createDateInTimeZone(
      {
        year: date.getFullYear(),
        month: date.getMonth() + 1,
        day: date.getDate(),
        hour: 0,
        minute: 0
      },
      props.timeZone
    );
    props.onTimeSlotPress(
      selectedInstant,
      selectedInstant.getHours(),
      selectedInstant.getMinutes()
    );
  }, [props.onTimeSlotPress, date, props.timeZone]);

  const handleAddVisit = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      triggerCreateVisit();
    },
    [triggerCreateVisit]
  );

  const handleCellClick = useCallback(() => {
    if (!canAddVisit) return;
    triggerCreateVisit();
  }, [canAddVisit, triggerCreateVisit]);

  const handleNavigateToDay = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      props.onNavigateToDay(date);
    },
    [props.onNavigateToDay, date]
  );

  const hiddenEventsCount = Math.max(
    0,
    props.events.length - MAX_VISIBLE_EVENTS
  );

  return (
    <div
      role={canAddVisit ? 'button' : undefined}
      tabIndex={canAddVisit ? -1 : undefined}
      onClick={handleCellClick}
      className={cn(
        'group relative flex h-[139px] flex-col gap-1 border-s border-t py-1.5 lg:pb-2 lg:pt-1',
        props.isFirstColumn && 'border-s-0',
        canAddVisit && 'cursor-pointer transition-colors hover:bg-accent/40'
      )}
    >
      <button
        onClick={handleNavigateToDay}
        className={cn(
          'relative z-10 flex size-6 translate-x-1 items-center justify-center rounded-full text-xs font-semibold hover:bg-accent focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring lg:px-2 rtl:-translate-x-1',
          !currentMonth && 'opacity-20',
          isTodayCell &&
            'bg-primary font-bold text-primary-foreground hover:bg-primary'
        )}
      >
        {day}
      </button>
      {canAddVisit && (
        <button
          type="button"
          onClick={handleAddVisit}
          aria-label={t('bigCalendar.addVisit')}
          className={cn(
            'absolute top-1 end-1 z-10 hidden items-center gap-1 rounded-md px-1.5 py-1 text-xs font-medium text-muted-foreground opacity-0 pointer-events-none transition-opacity 2xl:flex',
            'group-hover:opacity-100 group-hover:pointer-events-auto',
            'focus-visible:opacity-100 focus-visible:pointer-events-auto focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring',
            !currentMonth && 'group-hover:opacity-60'
          )}
        >
          <AddVisitIcon className="size-3.5" />
          <span className="hidden sm:inline">{t('bigCalendar.addVisit')}</span>
        </button>
      )}
      <div
        className={cn(
          'flex h-6 gap-1 px-2 lg:flex-1 lg:flex-col lg:gap-2 lg:px-0',
          !currentMonth && 'opacity-50'
        )}
      >
        {Array.from({ length: MAX_VISIBLE_EVENTS }).map((_, position) => {
          const event = props.events.find((e) => e.position === position);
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
}, areDayCellPropsEqual);
