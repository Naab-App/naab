import type { CalendarEvent } from '@/@types/common/big-calendar';
import { areIntervalsOverlapping, format, parseISO } from 'date-fns';
import { ar, enUS } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';

import { useCalendarContext } from '../../calendar-context';
import { CalendarTimeline } from '../../shared/calendar-timeline';
import { EventBlock } from '../../shared/event-block';
import { DayViewMultiDayEventsRow } from './day-view-multi-day-events-row';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/utils/common';
import {
  getEventBlockStyle,
  getVisibleHours,
  groupEvents,
  isWorkingHour
} from '@/utils/common/big-calendar';

interface CalendarDayViewProps {
  singleDayEvents: CalendarEvent[];
  multiDayEvents: CalendarEvent[];
}

export function CalendarDayView(props: CalendarDayViewProps) {
  const { i18n } = useTranslation();
  const calendar = useCalendarContext();

  const locale = i18n.language === 'ar' ? ar : enUS;

  const { hours, earliestEventHour, latestEventHour } = getVisibleHours(
    calendar.visibleHours,
    props.singleDayEvents
  );

  const dayEvents = props.singleDayEvents.filter((event) => {
    const eventDate = parseISO(event.startDate);
    return (
      eventDate.getDate() === calendar.selectedDate.getDate() &&
      eventDate.getMonth() === calendar.selectedDate.getMonth() &&
      eventDate.getFullYear() === calendar.selectedDate.getFullYear()
    );
  });

  const groupedEvents = groupEvents(dayEvents);

  const handleTimeSlotClick = (hour: number, minute: number) => {
    calendar.onTimeSlotPress?.(calendar.selectedDate, hour, minute);
  };

  return (
    <div className={cn('flex h-full flex-col', calendar.classNames?.dayView)}>
      <div className="flex flex-1 flex-col overflow-hidden">
        <div>
          <DayViewMultiDayEventsRow
            selectedDate={calendar.selectedDate}
            multiDayEvents={props.multiDayEvents}
          />
          <div className="relative z-20 flex border-b">
            <div className="w-18" />
            <span className="flex-1 border-s py-2 text-center text-xs font-medium text-muted-foreground">
              {format(calendar.selectedDate, 'EE', { locale })}{' '}
              <span className="font-semibold text-foreground">
                {format(calendar.selectedDate, 'd', { locale })}
              </span>
            </span>
          </div>
        </div>
        <ScrollArea
          className={cn(calendar.isFullScreen ? 'flex-1' : 'h-[800px]')}
          type="always"
        >
          <div className="flex">
            <div className="relative w-18">
              {hours.map((hour, index) => (
                <div key={hour} className="relative" style={{ height: '96px' }}>
                  <div className="absolute -top-3 end-2 flex h-6 items-center">
                    {index !== 0 && (
                      <span className="text-xs text-muted-foreground">
                        {format(new Date().setHours(hour, 0, 0, 0), 'hh a', {
                          locale
                        })}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
            <div className="relative flex-1 border-s">
              <div className="relative">
                {hours.map((hour, index) => {
                  const isDisabled = !isWorkingHour(
                    calendar.selectedDate,
                    hour,
                    calendar.workingHours
                  );
                  return (
                    <div
                      key={hour}
                      className={cn(
                        'relative',
                        isDisabled && 'pointer-events-none bg-muted/50'
                      )}
                      style={{ height: '96px' }}
                    >
                      {index !== 0 && (
                        <div className="pointer-events-none absolute inset-x-0 top-0 border-b" />
                      )}
                      {!isDisabled && (
                        <>
                          <div
                            className="absolute inset-x-0 top-0 h-[24px] cursor-pointer transition-colors hover:bg-accent"
                            onClick={() => handleTimeSlotClick(hour, 0)}
                          />
                          <div
                            className="absolute inset-x-0 top-[24px] h-[24px] cursor-pointer transition-colors hover:bg-accent"
                            onClick={() => handleTimeSlotClick(hour, 15)}
                          />
                          <div
                            className="absolute inset-x-0 top-[48px] h-[24px] cursor-pointer transition-colors hover:bg-accent"
                            onClick={() => handleTimeSlotClick(hour, 30)}
                          />
                          <div
                            className="absolute inset-x-0 top-[72px] h-[24px] cursor-pointer transition-colors hover:bg-accent"
                            onClick={() => handleTimeSlotClick(hour, 45)}
                          />
                        </>
                      )}
                      <div className="pointer-events-none absolute inset-x-0 top-1/2 border-b border-dashed" />
                    </div>
                  );
                })}
                {groupedEvents.map((group, groupIndex) =>
                  group.map((event) => {
                    let style = getEventBlockStyle(
                      event,
                      calendar.selectedDate,
                      groupIndex,
                      groupedEvents.length,
                      { from: earliestEventHour, to: latestEventHour }
                    );
                    const hasOverlap = groupedEvents.some(
                      (otherGroup, otherIndex) =>
                        otherIndex !== groupIndex &&
                        otherGroup.some((otherEvent) =>
                          areIntervalsOverlapping(
                            {
                              start: parseISO(event.startDate),
                              end: parseISO(event.endDate)
                            },
                            {
                              start: parseISO(otherEvent.startDate),
                              end: parseISO(otherEvent.endDate)
                            }
                          )
                        )
                    );
                    if (!hasOverlap)
                      style = { ...style, width: '100%', left: '0%' };
                    return (
                      <div
                        key={event.id}
                        className="absolute p-1"
                        style={style}
                      >
                        <EventBlock event={event} />
                      </div>
                    );
                  })
                )}
              </div>
              <CalendarTimeline
                firstVisibleHour={earliestEventHour}
                lastVisibleHour={latestEventHour}
              />
            </div>
          </div>
        </ScrollArea>
      </div>
    </div>
  );
}
