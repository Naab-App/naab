import {
  addDays,
  areIntervalsOverlapping,
  format,
  isSameDay,
  parseISO,
  startOfWeek
} from 'date-fns';
import { ar, enUS } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';
import { CalendarX } from '@phosphor-icons/react';

import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/utils/common';
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription
} from '@/components/ui/empty';
import {
  getEventBlockStyle,
  getVisibleHours,
  groupEvents,
  isWorkingHour
} from '@/utils/common/big-calendar';

import type { CalendarEvent } from '@/@types/common/big-calendar';

import { useCalendarContext } from '../../calendar-context';
import { CalendarTimeline } from '../../shared/calendar-timeline';
import { EventBlock } from '../../shared/event-block';
import { WeekViewMultiDayEventsRow } from './week-view-multi-day-events-row';

interface CalendarWeekViewProps {
  singleDayEvents: CalendarEvent[];
  multiDayEvents: CalendarEvent[];
}

export function CalendarWeekView(props: CalendarWeekViewProps) {
  const { t, i18n } = useTranslation();
  const calendar = useCalendarContext();

  const locale = i18n.language === 'ar' ? ar : enUS;

  const { hours, earliestEventHour, latestEventHour } = getVisibleHours(
    calendar.visibleHours,
    props.singleDayEvents
  );

  const weekStart = startOfWeek(calendar.selectedDate, {
    weekStartsOn: calendar.weekStartsOn
  });
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const handleTimeSlotClick = (day: Date, hour: number, minute: number) => {
    calendar.onTimeSlotPress?.(day, hour, minute);
  };

  return (
    <>
      <div className="flex flex-col items-center justify-center border-b py-4 sm:hidden">
        <Empty className="border-0 p-0 py-8">
          <EmptyHeader>
            <EmptyMedia variant="icon" className="mx-auto">
              <CalendarX className="size-5" />
            </EmptyMedia>
            <EmptyTitle>{t('bigCalendar.weekViewNotAvailable')}</EmptyTitle>
            <EmptyDescription>
              {t('bigCalendar.switchToOtherView')}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      </div>
      <div
        className={cn(
          'hidden h-full flex-col overflow-hidden sm:flex',
          calendar.classNames?.weekView
        )}
      >
        <div>
          <WeekViewMultiDayEventsRow
            selectedDate={calendar.selectedDate}
            multiDayEvents={props.multiDayEvents}
          />
          <div className="relative z-20 flex border-b">
            <div className="w-18" />
            <div className="grid flex-1 grid-cols-7 divide-x border-s">
              {weekDays.map((day, index) => (
                <span
                  key={index}
                  className="py-2 text-center text-xs font-medium text-muted-foreground"
                >
                  {format(day, 'EE', { locale })}{' '}
                  <span className="ms-1 font-semibold text-foreground">
                    {format(day, 'd', { locale })}
                  </span>
                </span>
              ))}
            </div>
          </div>
        </div>
        <ScrollArea
          className={cn(
            calendar.isFullScreen ? 'flex-1' : 'h-[736px]'
          )}
          type="always"
        >
          <div className="flex overflow-hidden">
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
              <div className="grid grid-cols-7 divide-x">
                {weekDays.map((day, dayIndex) => {
                  const dayEvents = props.singleDayEvents.filter(
                    (event) =>
                      isSameDay(parseISO(event.startDate), day) ||
                      isSameDay(parseISO(event.endDate), day)
                  );
                  const groupedEvents = groupEvents(dayEvents);
                  return (
                    <div key={dayIndex} className="relative">
                      {hours.map((hour, index) => {
                        const isDisabled = !isWorkingHour(
                          day,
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
                                  onClick={() => handleTimeSlotClick(day, hour, 0)}
                                />
                                <div
                                  className="absolute inset-x-0 top-[24px] h-[24px] cursor-pointer transition-colors hover:bg-accent"
                                  onClick={() => handleTimeSlotClick(day, hour, 15)}
                                />
                                <div
                                  className="absolute inset-x-0 top-[48px] h-[24px] cursor-pointer transition-colors hover:bg-accent"
                                  onClick={() => handleTimeSlotClick(day, hour, 30)}
                                />
                                <div
                                  className="absolute inset-x-0 top-[72px] h-[24px] cursor-pointer transition-colors hover:bg-accent"
                                  onClick={() => handleTimeSlotClick(day, hour, 45)}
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
                            day,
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
                  );
                })}
              </div>
              <CalendarTimeline
                firstVisibleHour={earliestEventHour}
                lastVisibleHour={latestEventHour}
              />
            </div>
          </div>
        </ScrollArea>
      </div>
    </>
  );
}
