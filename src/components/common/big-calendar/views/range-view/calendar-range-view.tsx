import { useCallback, useEffect, useRef, useState } from 'react';

import type { CalendarEvent } from '@/@types/common/big-calendar';
import { useDndMonitor } from '@dnd-kit/core';
import { CalendarX, Plus } from '@phosphor-icons/react';
import {
  addDays,
  areIntervalsOverlapping,
  differenceInMinutes,
  format,
  isSameDay,
  isToday,
  parseISO
} from 'date-fns';
import { ar, enUS } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';

import { useCalendarContext } from '../../calendar-context';
import { DraggableEventBadge, EventDropIndicator } from '../../dnd';
import { CalendarTimeline } from '../../shared/calendar-timeline';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/utils/common';
import {
  MINUTES_PER_SNAP,
  PIXELS_PER_HOUR,
  getEventBlockStyle,
  getRangeStartDate,
  getVisibleHours,
  groupEvents,
  isWorkingHour
} from '@/utils/common/big-calendar';

export function CalendarRangeView() {
  const { t, i18n } = useTranslation();
  const calendar = useCalendarContext();
  const [activeEvent, setActiveEvent] = useState<CalendarEvent | null>(null);
  const [dragType, setDragType] = useState<'move' | 'resize' | null>(null);
  const [snappedDeltaMinutes, setSnappedDeltaMinutes] = useState(0);
  const [dayOffset, setDayOffset] = useState(0);
  const [columnWidth, setColumnWidth] = useState(0);
  const [resizingEventId, setResizingEventId] = useState<
    CalendarEvent['id'] | null
  >(null);
  const [resizeDeltaMinutes, setResizeDeltaMinutes] = useState(0);
  const gridRef = useRef<HTMLDivElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const hasScrolledToNow = useRef(false);

  const calculateSnappedMinutes = useCallback(
    (
      deltaY: number,
      event: CalendarEvent | null,
      targetDayOffset: number
    ): number => {
      const rawMinutes = (deltaY / PIXELS_PER_HOUR) * 60;
      let snapped =
        Math.round(rawMinutes / MINUTES_PER_SNAP) * MINUTES_PER_SNAP;

      if (event) {
        const startDate = parseISO(event.startDate);
        const endDate = parseISO(event.endDate);
        const targetDayOfWeek = (startDate.getDay() + targetDayOffset + 7) % 7;
        const workingHoursForDay = calendar.workingHours[targetDayOfWeek];

        if (workingHoursForDay) {
          const eventStartMinutes =
            startDate.getHours() * 60 + startDate.getMinutes();
          const eventDuration = differenceInMinutes(endDate, startDate);
          const workingStartMinutes = workingHoursForDay.from * 60;
          const workingEndMinutes = workingHoursForDay.to * 60;

          const minOffset = workingStartMinutes - eventStartMinutes;
          const maxOffset =
            workingEndMinutes - (eventStartMinutes + eventDuration);

          snapped = Math.max(minOffset, Math.min(maxOffset, snapped));
        }
      }

      return snapped;
    },
    [calendar.workingHours]
  );

  const calculateResizeMinutes = useCallback(
    (deltaY: number, event: CalendarEvent | null): number => {
      const rawMinutes = (deltaY / PIXELS_PER_HOUR) * 60;
      let snapped =
        Math.round(rawMinutes / MINUTES_PER_SNAP) * MINUTES_PER_SNAP;

      if (event) {
        const startDate = parseISO(event.startDate);
        const endDate = parseISO(event.endDate);
        const currentDuration = differenceInMinutes(endDate, startDate);
        const dayOfWeek = startDate.getDay();
        const workingHoursForDay = calendar.workingHours[dayOfWeek];

        const minDuration = MINUTES_PER_SNAP;
        const minResize = minDuration - currentDuration;

        if (workingHoursForDay) {
          const eventEndMinutes =
            endDate.getHours() * 60 + endDate.getMinutes();
          const workingEndMinutes = workingHoursForDay.to * 60;
          const maxResize = workingEndMinutes - eventEndMinutes;
          snapped = Math.max(minResize, Math.min(maxResize, snapped));
        } else {
          snapped = Math.max(minResize, snapped);
        }
      }

      return snapped;
    },
    [calendar.workingHours]
  );

  const calculateDayOffset = useCallback(
    (deltaX: number): number => {
      if (columnWidth === 0) return 0;
      const offset = Math.round(deltaX / columnWidth);
      return Math.max(
        -(calendar.rangeDays - 1),
        Math.min(calendar.rangeDays - 1, offset)
      );
    },
    [columnWidth, calendar.rangeDays]
  );

  useDndMonitor({
    onDragStart(event) {
      const calendarEvent = event.active.data.current?.event as
        | CalendarEvent
        | undefined;
      const type = event.active.data.current?.type as
        | 'move'
        | 'resize'
        | undefined;

      if (calendarEvent && type) {
        setDragType(type);
        if (type === 'move') {
          setActiveEvent(calendarEvent);
          setSnappedDeltaMinutes(0);
          setDayOffset(0);
          if (gridRef.current) {
            setColumnWidth(gridRef.current.offsetWidth / calendar.rangeDays);
          }
        } else if (type === 'resize') {
          setResizingEventId(calendarEvent.id);
          setResizeDeltaMinutes(0);
        }
      }
    },
    onDragMove(event) {
      const calendarEvent = event.active.data.current?.event as
        | CalendarEvent
        | undefined;
      const type = event.active.data.current?.type as
        | 'move'
        | 'resize'
        | undefined;

      if (type === 'move') {
        const newDayOffset = calculateDayOffset(event.delta.x);
        const snapped = calculateSnappedMinutes(
          event.delta.y,
          calendarEvent ?? null,
          newDayOffset
        );
        setSnappedDeltaMinutes(snapped);
        setDayOffset(newDayOffset);
      } else if (type === 'resize') {
        const snapped = calculateResizeMinutes(
          event.delta.y,
          calendarEvent ?? null
        );
        setResizeDeltaMinutes(snapped);
      }
    },
    onDragEnd() {
      setActiveEvent(null);
      setDragType(null);
      setSnappedDeltaMinutes(0);
      setDayOffset(0);
      setResizingEventId(null);
      setResizeDeltaMinutes(0);
    },
    onDragCancel() {
      setActiveEvent(null);
      setDragType(null);
      setSnappedDeltaMinutes(0);
      setDayOffset(0);
      setResizingEventId(null);
      setResizeDeltaMinutes(0);
    }
  });

  const locale = i18n.language === 'ar' ? ar : enUS;

  const { hours, earliestEventHour, latestEventHour } = getVisibleHours(
    calendar.visibleHours,
    calendar.filteredEvents
  );

  const rangeStart = getRangeStartDate(
    calendar.selectedDate,
    calendar.rangeDays,
    calendar.weekStartsOn
  );
  const rangeDates = Array.from({ length: calendar.rangeDays }, (_, i) =>
    addDays(rangeStart, i)
  );
  const gridStyle = {
    gridTemplateColumns: `repeat(${calendar.rangeDays}, minmax(0, 1fr))`
  };
  const viewClassName =
    calendar.classNames?.rangeView ??
    (calendar.rangeDays === 1
      ? calendar.classNames?.dayView
      : calendar.classNames?.weekView);
  const showCompactNotice = calendar.rangeDays > 1;

  const handleTimeSlotClick = (day: Date, hour: number, minute: number) => {
    calendar.onTimeSlotPress?.(day, hour, minute);
  };

  useEffect(() => {
    if (hasScrolledToNow.current) return;
    const scrollArea = scrollAreaRef.current;
    if (!scrollArea) return;

    const viewport = scrollArea.querySelector(
      '[data-slot="scroll-area-viewport"]'
    );
    if (!viewport) return;

    const currentHour = new Date().getHours();
    const targetHour = Math.max(0, currentHour - 1);
    const scrollTop = targetHour * PIXELS_PER_HOUR;

    viewport.scrollTop = scrollTop;
    hasScrolledToNow.current = true;
  }, []);

  return (
    <>
      {showCompactNotice && (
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
      )}
      <div
        className={cn(
          showCompactNotice
            ? 'hidden h-full min-h-0 flex-col overflow-hidden sm:flex'
            : 'flex h-full min-h-0 flex-col overflow-hidden',
          viewClassName
        )}
      >
        <div>
          <div className="relative z-20 flex border-b">
            <div className="w-18" />
            <div className="grid flex-1 divide-x border-s" style={gridStyle}>
              {rangeDates.map((day, index) => (
                <span
                  key={index}
                  className="py-2 text-center text-xs font-medium text-muted-foreground"
                >
                  {format(day, 'EE', { locale })}{' '}
                  <span
                    className={cn(
                      'ms-1 font-semibold text-foreground',
                      isToday(day) &&
                        'rounded bg-[var(--error)] px-1.5 text-[var(--text-inverted)]'
                    )}
                  >
                    {format(day, 'd', { locale })}
                  </span>
                </span>
              ))}
            </div>
          </div>
        </div>
        <ScrollArea
          ref={scrollAreaRef}
          className="flex-1 min-h-0"
          type="always"
        >
          <div className="flex overflow-hidden">
            <div className="relative w-18">
              {hours.map((hour, index) => (
                <div key={hour} className="relative" style={{ height: `${PIXELS_PER_HOUR}px` }}>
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
              <div
                ref={gridRef}
                data-calendar-grid
                className="grid divide-x"
                style={gridStyle}
              >
                {rangeDates.map((day, dayIndex) => {
                  const dayEvents = calendar.filteredEvents.filter((event) =>
                    isSameDay(parseISO(event.startDate), day)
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
                              isDisabled &&
                                'pointer-events-none bg-muted/50 calendar-off-hours'
                            )}
                            style={{ height: `${PIXELS_PER_HOUR}px` }}
                          >
                            {index !== 0 && (
                              <div className="pointer-events-none absolute inset-x-0 top-0 border-b" />
                            )}
                            {!isDisabled && (
                              <>
                                <div
                                  className="group absolute inset-x-0 top-0 cursor-pointer transition-colors hover:bg-accent"
                                  style={{ height: `${PIXELS_PER_HOUR / 2}px` }}
                                  onClick={() =>
                                    handleTimeSlotClick(day, hour, 0)
                                  }
                                >
                                  <div className="flex h-full items-center justify-center gap-1.5 opacity-0 transition-opacity group-hover:opacity-100">
                                    <Plus
                                      className="size-4 text-muted-foreground"
                                      weight="bold"
                                    />
                                    <span className="text-xs font-medium text-muted-foreground">
                                      {t('bigCalendar.addAppointment')}
                                    </span>
                                  </div>
                                </div>
                                <div
                                  className="group absolute inset-x-0 cursor-pointer transition-colors hover:bg-accent"
                                  style={{ top: `${PIXELS_PER_HOUR / 2}px`, height: `${PIXELS_PER_HOUR / 2}px` }}
                                  onClick={() =>
                                    handleTimeSlotClick(day, hour, 30)
                                  }
                                >
                                  <div className="flex h-full items-center justify-center gap-1.5 opacity-0 transition-opacity group-hover:opacity-100">
                                    <Plus
                                      className="size-4 text-muted-foreground"
                                      weight="bold"
                                    />
                                    <span className="text-xs font-medium text-muted-foreground">
                                      {t('bigCalendar.addAppointment')}
                                    </span>
                                  </div>
                                </div>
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
                          const isBeingMoved =
                            activeEvent?.id === event.id && dragType === 'move';
                          const isBeingResized =
                            resizingEventId === event.id &&
                            dragType === 'resize';
                          return (
                            <div
                              key={event.id}
                              className="absolute z-10 p-1"
                              style={style}
                            >
                              <DraggableEventBadge
                                event={event}
                                isResizing={isBeingResized}
                                resizeDeltaMinutes={
                                  isBeingResized ? resizeDeltaMinutes : 0
                                }
                              />
                              {isBeingMoved && (
                                <EventDropIndicator
                                  snappedOffsetY={
                                    (snappedDeltaMinutes / 60) * PIXELS_PER_HOUR
                                  }
                                  dayOffset={dayOffset}
                                />
                              )}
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
                days={rangeDates}
              />
            </div>
          </div>
        </ScrollArea>
      </div>
    </>
  );
}
