import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useDndMonitor } from '@dnd-kit/core';
import { CalendarXIcon, PlusIcon } from '@phosphor-icons/react';
import { useVirtualizer } from '@tanstack/react-virtual';
import {
  addDays,
  addMinutes,
  differenceInMinutes,
  format,
  parseISO
} from 'date-fns';
import { ar, enUS } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';

import type { CalendarEvent } from '@/@types/common/big-calendar';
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
  calculateOverlapPositions,
  calculateSnappedMoveMinutes,
  calculateSnappedResizeMinutes,
  findNearestAvailableSlot,
  getConflictingEvents,
  getMaxResizeEndTime,
  getRangeStartDate,
  getVisibleHours,
  isWorkingHour,
  MINUTES_PER_SNAP,
  type OverlapPosition,
  PIXELS_PER_HOUR
} from '@/utils/common/big-calendar';
import {
  buildEventTimeMeta,
  createPinnedRangeExtractor,
  DRAG_ROW_OVERSCAN,
  EVENT_WINDOW_OVERSCAN_MINUTES,
  eventIntersectsMinuteWindow,
  getVisibleMinuteWindow,
  IDLE_ROW_OVERSCAN
} from '@/utils/common/big-calendar-virtualization';
import {
  createDateInTimeZone,
  getDateKeyFromDate,
  getDateKeyInTimeZone,
  getTimePartsInTimeZone,
  getWeekdayIndexInTimeZone
} from '@/utils/common/time-zone';

import { useCalendarContext } from '../../calendar-context';
import { DraggableEventBadge, EventDropIndicator } from '../../dnd';
import { CalendarTimeline } from '../../shared/calendar-timeline';
import { useColumnOverflow } from '../../shared/overflow-indicators';

const VIEWPORT_SELECTOR = '[data-slot="scroll-area-viewport"]';

function getRangeEventStyle(
  event: CalendarEvent,
  firstHour: number,
  lastHour: number,
  position: OverlapPosition,
  timeZone?: string
): {
  top: string;
  height: string;
  left: string;
  width: string;
} {
  const start = parseISO(event.startDate);
  const end = parseISO(event.endDate);
  const duration = differenceInMinutes(end, start);

  const { hour: startHour, minute: startMinute } = timeZone
    ? getTimePartsInTimeZone(start, timeZone)
    : { hour: start.getHours(), minute: start.getMinutes() };
  const startMinutes = startHour * 60 + startMinute;
  const firstHourMinutes = firstHour * 60;
  const visibleRangeMinutes = (lastHour - firstHour) * 60;
  const topMinutes = startMinutes - firstHourMinutes;

  const top = (topMinutes / visibleRangeMinutes) * 100;
  const height = (duration / visibleRangeMinutes) * 100;

  const width = 100 / position.totalColumns;
  const left = position.column * width;

  return {
    top: `${top}%`,
    height: `${height}%`,
    left: `${left}%`,
    width: `${width}%`
  };
}

export function CalendarRangeView() {
  const { t, i18n } = useTranslation();
  const calendar = useCalendarContext();
  const locale = i18n.language === 'ar' ? ar : enUS;
  const selectedTimeZone = calendar.timeZone;
  const [activeEvent, setActiveEvent] = useState<CalendarEvent | null>(null);
  const [dragType, setDragType] = useState<'move' | 'resize' | null>(null);
  const [snappedDeltaMinutes, setSnappedDeltaMinutes] = useState(0);
  const [dayOffset, setDayOffset] = useState(0);
  const [columnWidth, setColumnWidth] = useState(0);
  const [resizingEventId, setResizingEventId] = useState<
    CalendarEvent['id'] | null
  >(null);
  const [resizeDeltaMinutes, setResizeDeltaMinutes] = useState(0);
  const [viewportElement, setViewportElement] = useState<HTMLElement | null>(
    null
  );
  const [scrollState, setScrollState] = useState({
    scrollTop: 0,
    viewportHeight: 0
  });
  const gridRef = useRef<HTMLDivElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const hasScrolledToNow = useRef(false);

  const calculateSnappedMinutes = useCallback(
    (
      deltaY: number,
      event: CalendarEvent | null,
      targetDayOffset: number
    ): number => {
      if (!event) {
        const rawMinutes = (deltaY / PIXELS_PER_HOUR) * 60;
        return Math.round(rawMinutes / MINUTES_PER_SNAP) * MINUTES_PER_SNAP;
      }

      const startDate = parseISO(event.startDate);
      const endDate = parseISO(event.endDate);

      let snapped = calculateSnappedMoveMinutes(deltaY, startDate);

      const startWeekday = getWeekdayIndexInTimeZone(
        startDate,
        selectedTimeZone
      );
      const targetDayOfWeek = (startWeekday + targetDayOffset + 7) % 7;
      const workingHoursForDay = calendar.workingHours[targetDayOfWeek];

      if (workingHoursForDay) {
        const startTimeParts = getTimePartsInTimeZone(
          startDate,
          selectedTimeZone
        );
        const eventStartMinutes =
          startTimeParts.hour * 60 + startTimeParts.minute;
        const eventDuration = differenceInMinutes(endDate, startDate);
        const workingStartMinutes = workingHoursForDay.from * 60;
        const workingEndMinutes = workingHoursForDay.to * 60;

        const minOffset = workingStartMinutes - eventStartMinutes;
        const maxOffset =
          workingEndMinutes - (eventStartMinutes + eventDuration);

        snapped = Math.max(minOffset, Math.min(maxOffset, snapped));
      }

      return snapped;
    },
    [calendar.workingHours, selectedTimeZone]
  );

  const calculateResizeMinutes = useCallback(
    (deltaY: number, event: CalendarEvent | null): number => {
      if (!event) {
        const rawMinutes = (deltaY / PIXELS_PER_HOUR) * 60;
        return Math.round(rawMinutes / MINUTES_PER_SNAP) * MINUTES_PER_SNAP;
      }

      const startDate = parseISO(event.startDate);
      const endDate = parseISO(event.endDate);

      let snapped = calculateSnappedResizeMinutes(deltaY, endDate, startDate);

      const dayOfWeek = getWeekdayIndexInTimeZone(startDate, selectedTimeZone);
      const workingHoursForDay = calendar.workingHours[dayOfWeek];

      if (workingHoursForDay) {
        const endTimeParts = getTimePartsInTimeZone(endDate, selectedTimeZone);
        const eventEndMinutes = endTimeParts.hour * 60 + endTimeParts.minute;
        const workingEndMinutes = workingHoursForDay.to * 60;
        const maxResize = workingEndMinutes - eventEndMinutes;
        snapped = Math.min(maxResize, snapped);
      }

      return snapped;
    },
    [calendar.workingHours, selectedTimeZone]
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

      if (type === 'move' && calendarEvent) {
        const newDayOffset = calculateDayOffset(event.delta.x);
        let snapped = calculateSnappedMinutes(
          event.delta.y,
          calendarEvent,
          newDayOffset
        );

        const originalStartDate = parseISO(calendarEvent.startDate);
        const originalEndDate = parseISO(calendarEvent.endDate);
        const duration = differenceInMinutes(
          originalEndDate,
          originalStartDate
        );

        const proposedStart = addMinutes(
          addDays(originalStartDate, newDayOffset),
          snapped
        );
        const proposedEnd = addMinutes(proposedStart, duration);

        const conflicts = getConflictingEvents(
          calendar.events,
          proposedStart,
          proposedEnd,
          calendarEvent.dentistId,
          calendarEvent.patientId,
          calendarEvent.id
        );

        if (conflicts.length > 0) {
          const adjustedStart = findNearestAvailableSlot(
            calendar.events,
            proposedStart,
            duration,
            calendarEvent.dentistId,
            calendarEvent.patientId,
            calendarEvent.id,
            'both'
          );

          if (adjustedStart) {
            snapped = differenceInMinutes(
              adjustedStart,
              addDays(originalStartDate, newDayOffset)
            );
          }
        }

        setSnappedDeltaMinutes(snapped);
        setDayOffset(newDayOffset);
      } else if (type === 'resize' && calendarEvent) {
        let snapped = calculateResizeMinutes(event.delta.y, calendarEvent);

        const originalEnd = parseISO(calendarEvent.endDate);
        const maxEndTime = getMaxResizeEndTime(
          calendar.events,
          calendarEvent.id,
          calendarEvent.dentistId,
          calendarEvent.patientId,
          originalEnd
        );

        const proposedEndTime = addMinutes(originalEnd, snapped);
        if (proposedEndTime > maxEndTime) {
          snapped = differenceInMinutes(maxEndTime, originalEnd);
        }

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

  const todayKey = useMemo(
    () => getDateKeyInTimeZone(new Date(), selectedTimeZone),
    [selectedTimeZone]
  );

  const { hours, earliestEventHour, latestEventHour } = getVisibleHours(
    calendar.visibleHours,
    calendar.filteredEvents,
    selectedTimeZone
  );

  const rangeStart = getRangeStartDate(
    calendar.selectedDate,
    calendar.rangeDays,
    calendar.weekStartsOn
  );
  const rangeDates = useMemo(
    () =>
      Array.from({ length: calendar.rangeDays }, (_, i) =>
        addDays(rangeStart, i)
      ),
    [calendar.rangeDays, rangeStart]
  );
  const rangeDateKeys = useMemo(
    () => rangeDates.map((day) => getDateKeyFromDate(day)),
    [rangeDates]
  );
  const rangeTimelineDays = useMemo(
    () =>
      rangeDates.map((day) => {
        return createDateInTimeZone(
          {
            year: day.getFullYear(),
            month: day.getMonth() + 1,
            day: day.getDate(),
            hour: 12,
            minute: 0
          },
          selectedTimeZone
        );
      }),
    [rangeDates, selectedTimeZone]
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

  const handleTimeSlotClick = useCallback(
    (day: Date, hour: number, minute: number) => {
      const selectedInstant = createDateInTimeZone(
        {
          year: day.getFullYear(),
          month: day.getMonth() + 1,
          day: day.getDate(),
          hour,
          minute
        },
        selectedTimeZone
      );
      calendar.onTimeSlotPress?.(
        selectedInstant,
        selectedInstant.getHours(),
        selectedInstant.getMinutes()
      );
    },
    [calendar, selectedTimeZone]
  );

  const resizingEvent = useMemo(() => {
    if (resizingEventId === null) {
      return null;
    }
    return (
      calendar.filteredEvents.find((event) => event.id === resizingEventId) ??
      null
    );
  }, [calendar.filteredEvents, resizingEventId]);

  const pinnedRowIndexes = useMemo(() => {
    const pinnedEvent = activeEvent ?? resizingEvent;
    if (!pinnedEvent || hours.length === 0) {
      return [];
    }

    const rowIndex =
      getTimePartsInTimeZone(parseISO(pinnedEvent.startDate), selectedTimeZone)
        .hour - earliestEventHour;
    if (rowIndex < 0 || rowIndex >= hours.length) {
      return [];
    }

    return [rowIndex];
  }, [
    activeEvent,
    resizingEvent,
    hours.length,
    earliestEventHour,
    selectedTimeZone
  ]);

  const rowVirtualizer = useVirtualizer({
    count: hours.length,
    getScrollElement: () => viewportElement,
    estimateSize: () => PIXELS_PER_HOUR,
    overscan: dragType ? DRAG_ROW_OVERSCAN : IDLE_ROW_OVERSCAN,
    rangeExtractor: createPinnedRangeExtractor(pinnedRowIndexes)
  });
  const virtualRows = rowVirtualizer.getVirtualItems();
  const totalRowsHeight = rowVirtualizer.getTotalSize();

  useEffect(() => {
    const scrollArea = scrollAreaRef.current;
    if (!scrollArea) {
      setViewportElement(null);
      return;
    }

    const viewport = scrollArea.querySelector<HTMLElement>(VIEWPORT_SELECTOR);
    setViewportElement(viewport ?? null);
    if (!viewport) {
      return;
    }

    const updateScrollState = () => {
      setScrollState((previous) => {
        const next = {
          scrollTop: viewport.scrollTop,
          viewportHeight: viewport.clientHeight
        };
        if (
          previous.scrollTop === next.scrollTop &&
          previous.viewportHeight === next.viewportHeight
        ) {
          return previous;
        }
        return next;
      });
    };

    updateScrollState();

    let rafId: number | null = null;
    const handleScroll = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        updateScrollState();
      });
    };

    const observer = new ResizeObserver(updateScrollState);
    observer.observe(viewport);
    viewport.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
      }
      observer.disconnect();
      viewport.removeEventListener('scroll', handleScroll);
    };
  }, []);

  useEffect(() => {
    if (!selectedTimeZone) {
      return;
    }
    hasScrolledToNow.current = false;
  }, [selectedTimeZone]);

  useEffect(() => {
    if (hasScrolledToNow.current || !viewportElement) return;

    const currentHour = getTimePartsInTimeZone(
      new Date(),
      selectedTimeZone
    ).hour;
    const targetHour = Math.max(0, currentHour - 1);
    const scrollTop = targetHour * PIXELS_PER_HOUR;

    viewportElement.scrollTop = scrollTop;
    hasScrolledToNow.current = true;
  }, [selectedTimeZone, viewportElement]);

  const visibleMinuteWindow = useMemo(
    () =>
      getVisibleMinuteWindow(
        scrollState.scrollTop,
        scrollState.viewportHeight,
        earliestEventHour,
        EVENT_WINDOW_OVERSCAN_MINUTES
      ),
    [earliestEventHour, scrollState.scrollTop, scrollState.viewportHeight]
  );

  const eventMetaById = useMemo(() => {
    const result = new Map<
      CalendarEvent['id'],
      ReturnType<typeof buildEventTimeMeta>
    >();
    for (const event of calendar.filteredEvents) {
      result.set(event.id, buildEventTimeMeta(event, selectedTimeZone));
    }
    return result;
  }, [calendar.filteredEvents, selectedTimeZone]);

  const eventsByDayKey = useMemo(() => {
    const result = new Map<string, CalendarEvent[]>();
    for (const event of calendar.filteredEvents) {
      const eventMeta = eventMetaById.get(event.id);
      if (!eventMeta) continue;
      const dayEvents = result.get(eventMeta.dayKey);
      if (dayEvents) {
        dayEvents.push(event);
      } else {
        result.set(eventMeta.dayKey, [event]);
      }
    }
    return result;
  }, [calendar.filteredEvents, eventMetaById]);

  const { columnsWithAbove, columnsWithBelow } = useColumnOverflow({
    scrollAreaRef,
    eventsByColumnId: eventsByDayKey,
    earliestEventHour,
    timeZone: selectedTimeZone
  });

  const forcedEventIds = useMemo(() => {
    const result = new Set<CalendarEvent['id']>();
    if (activeEvent) {
      result.add(activeEvent.id);
    }
    if (resizingEventId !== null) {
      result.add(resizingEventId);
    }
    return result;
  }, [activeEvent, resizingEventId]);

  const visibleEventsByDayKey = useMemo(() => {
    const result = new Map<string, CalendarEvent[]>();
    for (const dayKey of rangeDateKeys) {
      const dayEvents = eventsByDayKey.get(dayKey) ?? [];
      const visibleEvents = dayEvents.filter((event) => {
        if (forcedEventIds.has(event.id)) {
          return true;
        }
        const eventMeta = eventMetaById.get(event.id);
        if (!eventMeta) {
          return false;
        }
        return eventIntersectsMinuteWindow(
          eventMeta.startMinutes,
          eventMeta.endMinutes,
          visibleMinuteWindow.start,
          visibleMinuteWindow.end
        );
      });
      result.set(dayKey, visibleEvents);
    }
    return result;
  }, [
    eventsByDayKey,
    eventMetaById,
    forcedEventIds,
    rangeDateKeys,
    visibleMinuteWindow.end,
    visibleMinuteWindow.start
  ]);

  return (
    <>
      {showCompactNotice && (
        <div className="flex flex-col items-center justify-center border-b py-4 sm:hidden">
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <CalendarXIcon className="size-5" />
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
              {rangeDates.map((day, dayIndex) => {
                const dayKey = rangeDateKeys[dayIndex];
                const hasAbove = dayKey
                  ? columnsWithAbove.has(dayKey)
                  : false;
                return (
                  <div
                    key={day.toISOString()}
                    className="relative py-2 text-center text-xs font-medium text-muted-foreground"
                  >
                    {format(day, 'EE', { locale })}{' '}
                    <span
                      className={cn(
                        'ms-1 font-semibold text-foreground',
                        dayKey === todayKey &&
                          'rounded bg-[var(--primary)] px-1.5 text-[var(--text-inverted)]'
                      )}
                    >
                      {format(day, 'd', { locale })}
                    </span>
                    <div
                      aria-hidden="true"
                      className={cn(
                        'absolute inset-x-0 bottom-0 h-0.5 bg-primary transition-opacity duration-200',
                        hasAbove ? 'opacity-50' : 'opacity-0'
                      )}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
        <div className="relative flex-1 min-h-0">
          <ScrollArea ref={scrollAreaRef} className="h-full" type="always">
            <div className="flex flex-col">
              <div className="flex overflow-hidden">
              <div
                className="relative w-18 shrink-0"
                style={{ height: `${totalRowsHeight}px` }}
              >
                {virtualRows.map((row) => {
                  const hour = hours[row.index];
                  if (hour === undefined) {
                    return null;
                  }
                  return (
                    <div
                      key={row.key}
                      className="absolute inset-x-0"
                      style={{
                        height: `${row.size}px`,
                        transform: `translateY(${row.start}px)`
                      }}
                    >
                      <div className="absolute -top-3 end-2 flex h-6 items-center">
                        {row.index !== 0 && (
                          <span className="text-xs text-muted-foreground">
                            {format(
                              new Date().setHours(hour, 0, 0, 0),
                              'hh a',
                              {
                                locale
                              }
                            )}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
              <div
                className="relative flex-1 border-s"
                style={{ height: `${totalRowsHeight}px` }}
              >
                <div
                  ref={gridRef}
                  data-calendar-grid
                  className="grid h-full divide-x"
                  style={gridStyle}
                >
                  {rangeDates.map((day, dayIndex) => {
                    const dayKey = rangeDateKeys[dayIndex];
                    const dayEvents = visibleEventsByDayKey.get(dayKey) ?? [];
                    const timelineDay = rangeTimelineDays[dayIndex] ?? day;
                    const overlapPositions =
                      calculateOverlapPositions(dayEvents);
                    return (
                      <div key={day.toISOString()} className="relative h-full">
                        {virtualRows.map((row) => {
                          const hour = hours[row.index];
                          if (hour === undefined) {
                            return null;
                          }
                          const isOffHours = !isWorkingHour(
                            timelineDay,
                            hour,
                            calendar.workingHours,
                            selectedTimeZone
                          );
                          return (
                            <div
                              key={`${day.toISOString()}-${row.key}`}
                              className={cn(
                                'absolute inset-x-0',
                                isOffHours && 'bg-muted/50 calendar-off-hours'
                              )}
                              style={{
                                height: `${row.size}px`,
                                transform: `translateY(${row.start}px)`
                              }}
                            >
                              {row.index !== 0 && (
                                <div className="pointer-events-none absolute inset-x-0 top-0 border-b" />
                              )}
                              {(calendar.patientsCount ?? 0) > 0 && (
                                <>
                                  <div
                                    className="group absolute inset-x-0 top-0 cursor-pointer transition-colors 2xl:hover:bg-accent active:bg-accent"
                                    style={{
                                      height: `${PIXELS_PER_HOUR / 2}px`
                                    }}
                                    onClick={() =>
                                      handleTimeSlotClick(day, hour, 0)
                                    }
                                  >
                                    <div className="hidden h-full items-center justify-center gap-1.5 opacity-0 transition-opacity group-hover:opacity-100 2xl:flex">
                                      <PlusIcon
                                        className="size-4 text-muted-foreground"
                                        weight="bold"
                                      />
                                      <span className="hidden sm:inline text-xs font-medium text-muted-foreground">
                                        {t('bigCalendar.addVisit')}
                                      </span>
                                    </div>
                                  </div>
                                  <div
                                    className="group absolute inset-x-0 cursor-pointer transition-colors 2xl:hover:bg-accent active:bg-accent"
                                    style={{
                                      top: `${PIXELS_PER_HOUR / 2}px`,
                                      height: `${PIXELS_PER_HOUR / 2}px`
                                    }}
                                    onClick={() =>
                                      handleTimeSlotClick(day, hour, 30)
                                    }
                                  >
                                    <div className="hidden h-full items-center justify-center gap-1.5 opacity-0 transition-opacity group-hover:opacity-100 2xl:flex">
                                      <PlusIcon
                                        className="size-4 text-muted-foreground"
                                        weight="bold"
                                      />
                                      <span className="hidden sm:inline text-xs font-medium text-muted-foreground">
                                        {t('bigCalendar.addVisit')}
                                      </span>
                                    </div>
                                  </div>
                                </>
                              )}
                              <div className="pointer-events-none absolute inset-x-0 top-1/2 border-b border-dashed" />
                            </div>
                          );
                        })}
                        {dayEvents.map((event) => {
                          const position = overlapPositions.get(event.id) ?? {
                            column: 0,
                            totalColumns: 1
                          };
                          const style = getRangeEventStyle(
                            event,
                            earliestEventHour,
                            latestEventHour,
                            position,
                            selectedTimeZone
                          );
                          const isBeingMoved =
                            activeEvent?.id === event.id && dragType === 'move';
                          const isBeingResized =
                            resizingEventId === event.id &&
                            dragType === 'resize';
                          return (
                            <div
                              key={event.id}
                              className="absolute z-10 px-0.5 py-1 hover:z-[15]"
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
                        })}
                      </div>
                    );
                  })}
                </div>
                <CalendarTimeline
                  firstVisibleHour={earliestEventHour}
                  lastVisibleHour={latestEventHour}
                  days={rangeTimelineDays}
                  timeZone={selectedTimeZone}
                />
              </div>
              </div>
              <div
                aria-hidden="true"
                className="sticky bottom-0 z-20 pointer-events-none"
              >
                <div className="flex">
                  <div className="w-18 shrink-0" />
                  <div
                    className="grid flex-1 border-s"
                    style={gridStyle}
                  >
                    {rangeDates.map((day, dayIndex) => {
                      const dayKey = rangeDateKeys[dayIndex];
                      const hasBelow = dayKey
                        ? columnsWithBelow.has(dayKey)
                        : false;
                      return (
                        <div
                          key={day.toISOString()}
                          className={cn(
                            'h-0.5 bg-primary transition-opacity duration-200',
                            hasBelow ? 'opacity-50' : 'opacity-0'
                          )}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </ScrollArea>
        </div>
      </div>
    </>
  );
}
