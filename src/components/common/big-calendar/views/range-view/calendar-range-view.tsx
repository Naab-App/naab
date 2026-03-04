import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CalendarEvent } from '@/@types/common/big-calendar';
import { useDndMonitor } from '@dnd-kit/core';
import { CalendarXIcon } from '@phosphor-icons/react';
import {
  addDays,
  addMinutes,
  differenceInMinutes,
  format,
  parseISO
} from 'date-fns';
import { ar, enUS } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';
import { useCalendarContext } from '@/components/common/big-calendar/calendar-context';
import { TimeZoneSelector } from '@/components/common/big-calendar/header/time-zone-selector';
import { CalendarTimeline } from '@/components/common/big-calendar/shared/calendar-timeline';
import { useColumnOverflow } from '@/components/common/big-calendar/shared/overflow-indicators';
import { VerticalScrollHints } from '@/components/common/big-calendar/shared/vertical-scroll-hints';
import { RangeDayColumn } from '@/components/common/big-calendar/views/range-view/range-day-column';
import { RangeDropOverlayLayer } from '@/components/common/big-calendar/views/range-view/range-drop-overlay';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  MINUTES_PER_SNAP,
  calculateSnappedMoveMinutes,
  calculateSnappedResizeMinutes,
  calculateSnappedResizeTopMinutes,
  getConflictingEvents,
  getMaxResizeEndTime,
  getMinResizeStartTime,
  getRangeStartDate,
  getVisibleHours
} from '@/utils/common/big-calendar';
import type { CalendarEventRenderSegment } from '@/utils/common/big-calendar-segments';
import {
  buildDayWindowsForDates,
  buildEventRenderSegments,
  eventSpansMultipleDays
} from '@/utils/common/big-calendar-segments';
import {
  EVENT_WINDOW_OVERSCAN_MINUTES,
  eventIntersectsMinuteWindow,
  getVisibleMinuteWindow
} from '@/utils/common/big-calendar-virtualization';
import { cn } from '@/utils/common/cn';
import {
  createDateInTimeZone,
  getDateKeyInTimeZone,
  getTimePartsInTimeZone,
  getWeekdayIndexInTimeZone
} from '@/utils/common/time-zone';

const VIEWPORT_SELECTOR = '[data-slot="scroll-area-viewport"]';
const EMPTY_SEGMENTS: CalendarEventRenderSegment[] = [];
const SCROLL_THRESHOLD_PX = 80;
const SCROLL_THROTTLE_MS = 100;

function CalendarRangeViewInner() {
  const { t, i18n } = useTranslation();
  const calendar = useCalendarContext();
  const locale = i18n.language === 'ar' ? ar : enUS;
  const selectedTimeZone = calendar.timeZone;
  const onTimeSlotPress = calendar.onTimeSlotPress;
  const pixelsPerHour = calendar.pixelsPerHour;

  const [activeEvent, setActiveEvent] = useState<CalendarEvent | null>(null);
  const [dragType, setDragType] = useState<
    'move' | 'resize' | 'resize-top' | null
  >(null);
  const snappedDeltaMinutesRef = useRef(0);
  const dayOffsetRef = useRef(0);
  const hasDragConflictRef = useRef(false);
  const columnWidthRef = useRef(0);
  const isDraggingRef = useRef(false);

  const [resizingEventId, setResizingEventId] = useState<
    CalendarEvent['id'] | null
  >(null);
  const [resizeDeltaMinutes, setResizeDeltaMinutes] = useState(0);
  const [resizingTopEventId, setResizingTopEventId] = useState<
    CalendarEvent['id'] | null
  >(null);
  const [resizeTopDeltaMinutes, setResizeTopDeltaMinutes] = useState(0);
  const [viewportElement, setViewportElement] = useState<HTMLElement | null>(
    null
  );
  const [scrollState, setScrollState] = useState({
    scrollTop: 0,
    viewportHeight: 0
  });
  const scrollStateRef = useRef(scrollState);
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
        const rawMinutes = (deltaY / pixelsPerHour) * 60;

        return Math.round(rawMinutes / MINUTES_PER_SNAP) * MINUTES_PER_SNAP;
      }

      const startDate = parseISO(event.startDate);
      const endDate = parseISO(event.endDate);

      let snapped = calculateSnappedMoveMinutes(
        deltaY,
        startDate,
        pixelsPerHour
      );

      const eventDuration = differenceInMinutes(endDate, startDate);
      const proposedStart = addMinutes(
        addDays(startDate, targetDayOffset),
        snapped
      );
      const proposedEnd = addMinutes(proposedStart, eventDuration);

      const bypassWorkingHoursClamp =
        eventSpansMultipleDays(startDate, endDate, selectedTimeZone) ||
        eventSpansMultipleDays(proposedStart, proposedEnd, selectedTimeZone);
      if (bypassWorkingHoursClamp) {
        return snapped;
      }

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
        const workingStartMinutes = workingHoursForDay.from * 60;
        const workingEndMinutes = workingHoursForDay.to * 60;

        const minOffset = workingStartMinutes - eventStartMinutes;
        const maxOffset =
          workingEndMinutes - (eventStartMinutes + eventDuration);

        snapped = Math.max(minOffset, Math.min(maxOffset, snapped));
      }

      return snapped;
    },
    [calendar.workingHours, selectedTimeZone, pixelsPerHour]
  );

  const calculateResizeMinutes = useCallback(
    (deltaY: number, event: CalendarEvent | null): number => {
      if (!event) {
        const rawMinutes = (deltaY / pixelsPerHour) * 60;

        return Math.round(rawMinutes / MINUTES_PER_SNAP) * MINUTES_PER_SNAP;
      }

      const startDate = parseISO(event.startDate);
      const endDate = parseISO(event.endDate);

      let snapped = calculateSnappedResizeMinutes(
        deltaY,
        endDate,
        startDate,
        pixelsPerHour
      );

      const proposedEnd = addMinutes(endDate, snapped);
      const bypassWorkingHoursClamp =
        eventSpansMultipleDays(startDate, endDate, selectedTimeZone) ||
        eventSpansMultipleDays(startDate, proposedEnd, selectedTimeZone);
      if (bypassWorkingHoursClamp) {
        return snapped;
      }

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
    [calendar.workingHours, selectedTimeZone, pixelsPerHour]
  );

  const calculateResizeTopMinutes = useCallback(
    (deltaY: number, event: CalendarEvent | null): number => {
      if (!event) {
        const rawMinutes = (deltaY / pixelsPerHour) * 60;

        return Math.round(rawMinutes / MINUTES_PER_SNAP) * MINUTES_PER_SNAP;
      }

      const startDate = parseISO(event.startDate);
      const endDate = parseISO(event.endDate);

      let snapped = calculateSnappedResizeTopMinutes(
        deltaY,
        startDate,
        endDate,
        pixelsPerHour
      );

      const proposedStart = addMinutes(startDate, snapped);
      const bypassWorkingHoursClamp =
        eventSpansMultipleDays(startDate, endDate, selectedTimeZone) ||
        eventSpansMultipleDays(proposedStart, endDate, selectedTimeZone);
      if (bypassWorkingHoursClamp) {
        return snapped;
      }

      const dayOfWeek = getWeekdayIndexInTimeZone(startDate, selectedTimeZone);
      const workingHoursForDay = calendar.workingHours[dayOfWeek];

      if (workingHoursForDay) {
        const startTimeParts = getTimePartsInTimeZone(
          startDate,
          selectedTimeZone
        );
        const eventStartMinutes =
          startTimeParts.hour * 60 + startTimeParts.minute;
        const workingStartMinutes = workingHoursForDay.from * 60;
        const minResize = workingStartMinutes - eventStartMinutes;
        snapped = Math.max(minResize, snapped);
      }

      return snapped;
    },
    [calendar.workingHours, selectedTimeZone, pixelsPerHour]
  );

  const calculateDayOffset = useCallback(
    (deltaX: number): number => {
      if (columnWidthRef.current === 0) return 0;
      const offset = Math.round(deltaX / columnWidthRef.current);

      return Math.max(
        -(calendar.rangeDays - 1),
        Math.min(calendar.rangeDays - 1, offset)
      );
    },
    [calendar.rangeDays]
  );

  useDndMonitor({
    onDragStart(event) {
      const calendarEvent = event.active.data.current?.event as
        | CalendarEvent
        | undefined;
      const type = event.active.data.current?.type as
        | 'move'
        | 'resize'
        | 'resize-top'
        | undefined;

      if (calendarEvent && type) {
        isDraggingRef.current = true;
        setDragType(type);
        if (type === 'move') {
          setActiveEvent(calendarEvent);
          snappedDeltaMinutesRef.current = 0;
          dayOffsetRef.current = 0;
          hasDragConflictRef.current = false;
          if (gridRef.current) {
            columnWidthRef.current =
              gridRef.current.offsetWidth / calendar.rangeDays;
          }
        } else if (type === 'resize') {
          setResizingEventId(calendarEvent.id);
          setResizeDeltaMinutes(0);
        } else if (type === 'resize-top') {
          setResizingTopEventId(calendarEvent.id);
          setResizeTopDeltaMinutes(0);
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
        | 'resize-top'
        | undefined;

      if (type === 'move' && calendarEvent) {
        const newDayOffset = calculateDayOffset(event.delta.x);
        const snapped = calculateSnappedMinutes(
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

        hasDragConflictRef.current = conflicts.length > 0;
        snappedDeltaMinutesRef.current = snapped;
        dayOffsetRef.current = newDayOffset;
      } else if (type === 'resize' && calendarEvent) {
        let snapped = calculateResizeMinutes(event.delta.y, calendarEvent);

        const originalEnd = parseISO(calendarEvent.endDate);
        const maxEndTime = getMaxResizeEndTime(
          calendar.events,
          calendarEvent.id,
          calendarEvent.dentistId,
          calendarEvent.patientId,
          originalEnd,
          'none'
        );

        const proposedEndTime = addMinutes(originalEnd, snapped);
        if (proposedEndTime > maxEndTime) {
          snapped = differenceInMinutes(maxEndTime, originalEnd);
        }

        setResizeDeltaMinutes(snapped);
      } else if (type === 'resize-top' && calendarEvent) {
        let snapped = calculateResizeTopMinutes(event.delta.y, calendarEvent);

        const originalStart = parseISO(calendarEvent.startDate);
        const minStartTime = getMinResizeStartTime(
          calendar.events,
          calendarEvent.id,
          calendarEvent.dentistId,
          calendarEvent.patientId,
          originalStart,
          'none'
        );

        const proposedStartTime = addMinutes(originalStart, snapped);
        if (proposedStartTime < minStartTime) {
          snapped = differenceInMinutes(minStartTime, originalStart);
        }

        setResizeTopDeltaMinutes(snapped);
      }
    },
    onDragEnd() {
      isDraggingRef.current = false;
      setActiveEvent(null);
      setDragType(null);
      snappedDeltaMinutesRef.current = 0;
      dayOffsetRef.current = 0;
      hasDragConflictRef.current = false;
      setResizingEventId(null);
      setResizeDeltaMinutes(0);
      setResizingTopEventId(null);
      setResizeTopDeltaMinutes(0);
    },
    onDragCancel() {
      isDraggingRef.current = false;
      setActiveEvent(null);
      setDragType(null);
      snappedDeltaMinutesRef.current = 0;
      dayOffsetRef.current = 0;
      hasDragConflictRef.current = false;
      setResizingEventId(null);
      setResizeDeltaMinutes(0);
      setResizingTopEventId(null);
      setResizeTopDeltaMinutes(0);
    }
  });

  const todayKey = useMemo(
    () => getDateKeyInTimeZone(new Date(), selectedTimeZone),
    [selectedTimeZone]
  );

  const { hours, earliestEventHour, latestEventHour } = useMemo(
    () =>
      getVisibleHours(
        calendar.visibleHours,
        calendar.filteredEvents,
        selectedTimeZone
      ),
    [calendar.visibleHours, calendar.filteredEvents, selectedTimeZone]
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
  const rangeDayWindows = useMemo(
    () => buildDayWindowsForDates(rangeDates, selectedTimeZone),
    [rangeDates, selectedTimeZone]
  );
  const rangeDateKeys = useMemo(
    () => rangeDayWindows.map((dayWindow) => dayWindow.dayKey),
    [rangeDayWindows]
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
  const gridStyle = useMemo(
    () => ({
      gridTemplateColumns: `repeat(${calendar.rangeDays}, minmax(0, 1fr))`
    }),
    [calendar.rangeDays]
  );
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
      onTimeSlotPress?.(
        selectedInstant,
        selectedInstant.getHours(),
        selectedInstant.getMinutes()
      );
    },
    [onTimeSlotPress, selectedTimeZone]
  );

  const totalRowsHeight = hours.length * pixelsPerHour;

  useEffect(() => {
    scrollStateRef.current = scrollState;
  }, [scrollState]);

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

    let lastScrollUpdate = 0;
    const runScrollUpdate = () => {
      const next = {
        scrollTop: viewport.scrollTop,
        viewportHeight: viewport.clientHeight
      };
      const previous = scrollStateRef.current;
      const scrollDelta = Math.abs(next.scrollTop - previous.scrollTop);
      const viewportChanged = previous.viewportHeight !== next.viewportHeight;
      const dragging = isDraggingRef.current;
      const now = Date.now();
      const timeSinceLastUpdate = now - lastScrollUpdate;
      const skipped =
        !dragging &&
        scrollDelta < SCROLL_THRESHOLD_PX &&
        !viewportChanged &&
        timeSinceLastUpdate < SCROLL_THROTTLE_MS;
      if (skipped) {
        return;
      }

      lastScrollUpdate = now;
      scrollStateRef.current = next;
      setScrollState(next);
    };

    runScrollUpdate();

    let rafId: number | null = null;
    const handleScroll = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        runScrollUpdate();
      });
    };

    const observer = new ResizeObserver(runScrollUpdate);
    observer.observe(viewport);
    viewport.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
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

  const visibleMinuteWindow = useMemo(() => {
    return getVisibleMinuteWindow(
      scrollState.scrollTop,
      scrollState.viewportHeight,
      earliestEventHour,
      EVENT_WINDOW_OVERSCAN_MINUTES,
      pixelsPerHour
    );
  }, [
    earliestEventHour,
    scrollState.scrollTop,
    scrollState.viewportHeight,
    pixelsPerHour
  ]);

  const sourceEventById = useMemo(
    () =>
      new Map(
        calendar.filteredEvents.map((event) => [event.id, event] as const)
      ),
    [calendar.filteredEvents]
  );

  const previewEvents = useMemo(() => {
    if (
      dragType === 'resize' &&
      resizingEventId !== null &&
      resizeDeltaMinutes !== 0
    ) {
      return calendar.filteredEvents.map((event) => {
        if (event.id !== resizingEventId) return event;
        const originalEnd = parseISO(event.endDate);
        const nextEnd = addMinutes(originalEnd, resizeDeltaMinutes);

        return {
          ...event,
          endDate: nextEnd.toISOString()
        };
      });
    }

    if (
      dragType === 'resize-top' &&
      resizingTopEventId !== null &&
      resizeTopDeltaMinutes !== 0
    ) {
      return calendar.filteredEvents.map((event) => {
        if (event.id !== resizingTopEventId) return event;
        const originalStart = parseISO(event.startDate);
        const nextStart = addMinutes(originalStart, resizeTopDeltaMinutes);

        return {
          ...event,
          startDate: nextStart.toISOString()
        };
      });
    }

    return calendar.filteredEvents;
  }, [
    calendar.filteredEvents,
    dragType,
    resizeDeltaMinutes,
    resizeTopDeltaMinutes,
    resizingEventId,
    resizingTopEventId
  ]);

  const segments = useMemo(
    () =>
      buildEventRenderSegments(
        previewEvents,
        rangeDayWindows,
        selectedTimeZone,
        sourceEventById
      ),
    [previewEvents, rangeDayWindows, selectedTimeZone, sourceEventById]
  );

  const initialVisitStartMinutes = useMemo(() => {
    if (segments.length === 0) {
      return null;
    }

    let earliestSegment = segments[0];
    let earliestSegmentTimestamp = Date.parse(earliestSegment.startDate);

    for (let index = 1; index < segments.length; index += 1) {
      const segment = segments[index];
      const segmentTimestamp = Date.parse(segment.startDate);

      if (segmentTimestamp < earliestSegmentTimestamp) {
        earliestSegment = segment;
        earliestSegmentTimestamp = segmentTimestamp;
      }
    }

    return earliestSegment.startMinutes;
  }, [segments]);

  useEffect(() => {
    if (hasScrolledToNow.current || !viewportElement) {
      return;
    }
    if (initialVisitStartMinutes === null && calendar.events.length === 0) {
      return;
    }

    const fallbackTimeParts = getTimePartsInTimeZone(
      new Date(),
      selectedTimeZone
    );
    const fallbackMinutes = Math.max(
      0,
      (fallbackTimeParts.hour - 1) * 60 + fallbackTimeParts.minute
    );
    const targetMinutes = initialVisitStartMinutes ?? fallbackMinutes;
    const firstVisibleMinute = earliestEventHour * 60;
    const minutesFromTop = Math.max(0, targetMinutes - firstVisibleMinute);
    const targetScrollTop =
      (minutesFromTop / 60) * pixelsPerHour - viewportElement.clientHeight / 2;
    const maxScrollTop = Math.max(
      0,
      viewportElement.scrollHeight - viewportElement.clientHeight
    );

    viewportElement.scrollTop = Math.min(
      maxScrollTop,
      Math.max(0, targetScrollTop)
    );
    hasScrolledToNow.current = true;
  }, [
    calendar.events.length,
    earliestEventHour,
    initialVisitStartMinutes,
    pixelsPerHour,
    selectedTimeZone,
    viewportElement
  ]);

  const segmentsByDayKey = useMemo(() => {
    const result = new Map<string, CalendarEventRenderSegment[]>();
    for (const segment of segments) {
      const daySegments = result.get(segment.dayKey);
      if (daySegments) {
        daySegments.push(segment);
      } else {
        result.set(segment.dayKey, [segment]);
      }
    }

    return result;
  }, [segments]);

  const { hasAnyAbove, hasAnyBelow } = useColumnOverflow({
    scrollAreaRef,
    eventsByColumnId: segmentsByDayKey,
    earliestEventHour,
    pixelsPerHour
  });

  const forcedEventIds = useMemo(() => {
    const result = new Set<CalendarEvent['id']>();
    if (activeEvent) {
      result.add(activeEvent.id);
    }
    if (resizingEventId !== null) {
      result.add(resizingEventId);
    }
    if (resizingTopEventId !== null) {
      result.add(resizingTopEventId);
    }

    return result;
  }, [activeEvent, resizingEventId, resizingTopEventId]);

  const visibleSegmentsByDayKey = useMemo(() => {
    const result = new Map<string, CalendarEventRenderSegment[]>();
    for (const dayKey of rangeDateKeys) {
      const daySegments = segmentsByDayKey.get(dayKey) ?? [];
      const visibleSegments = daySegments.filter((segment) => {
        if (forcedEventIds.has(segment.id)) {
          return true;
        }

        return eventIntersectsMinuteWindow(
          segment.startMinutes,
          segment.endMinutes,
          visibleMinuteWindow.start,
          visibleMinuteWindow.end
        );
      });
      result.set(dayKey, visibleSegments);
    }

    return result;
  }, [
    forcedEventIds,
    rangeDateKeys,
    segmentsByDayKey,
    visibleMinuteWindow.end,
    visibleMinuteWindow.start
  ]);

  const previousVisibleSegmentsByDayKeyRef = useRef<
    Map<string, CalendarEventRenderSegment[]>
  >(new Map());
  const stableVisibleSegmentsByDayKey = useMemo(() => {
    const previous = previousVisibleSegmentsByDayKeyRef.current;
    const result = new Map<string, CalendarEventRenderSegment[]>();
    let hasChanges = false;

    for (const [dayKey, daySegments] of visibleSegmentsByDayKey) {
      const previousSegments = previous.get(dayKey);
      if (previousSegments && previousSegments.length === daySegments.length) {
        const sameSegments = daySegments.every((segment, index) => {
          const previousSegment = previousSegments[index];
          if (!previousSegment) return false;

          if (previousSegment === segment) {
            return true;
          }

          return (
            previousSegment.segmentKey === segment.segmentKey &&
            previousSegment.startDate === segment.startDate &&
            previousSegment.endDate === segment.endDate &&
            previousSegment.startMinutes === segment.startMinutes &&
            previousSegment.endMinutes === segment.endMinutes &&
            previousSegment.event.id === segment.event.id &&
            previousSegment.event.startDate === segment.event.startDate &&
            previousSegment.event.endDate === segment.event.endDate &&
            previousSegment.event.dentistId === segment.event.dentistId &&
            previousSegment.event.status === segment.event.status &&
            previousSegment.event.isReadOnly === segment.event.isReadOnly &&
            previousSegment.event.invoiceStatus === segment.event.invoiceStatus
          );
        });
        if (sameSegments) {
          result.set(dayKey, previousSegments);
          continue;
        }
      }
      hasChanges = true;
      result.set(dayKey, daySegments);
    }

    for (const dayKey of previous.keys()) {
      if (!visibleSegmentsByDayKey.has(dayKey)) {
        hasChanges = true;
      }
    }

    if (!hasChanges && result.size === previous.size) {
      return previous;
    }

    previousVisibleSegmentsByDayKeyRef.current = result;

    return result;
  }, [visibleSegmentsByDayKey]);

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
          <div className="relative z-20 flex border-b border-border/80">
            <div className="min-w-[60px] w-12 md:w-18 shrink-0">
              <TimeZoneSelector
                value={calendar.timeZone}
                onChange={calendar.setTimeZone}
              />
            </div>
            <div className="grid flex-1 divide-x border-s" style={gridStyle}>
              {rangeDates.map((day, dayIndex) => {
                const dayKey = rangeDateKeys[dayIndex];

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
                          'rounded bg-(--primary) px-1.5 text-text-inverted'
                      )}
                    >
                      {format(day, 'd', { locale })}
                    </span>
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
                  className="relative min-w-[60px] w-12 md:w-18 shrink-0 transition-[height] duration-200 ease-out"
                  style={{ height: `${totalRowsHeight}px` }}
                >
                  {hours.map((hour, hourIndex) => (
                    <div
                      key={hour}
                      className="absolute inset-x-0 transition-[height,transform] duration-200 ease-out"
                      style={{
                        height: `${pixelsPerHour}px`,
                        transform: `translateY(${hourIndex * pixelsPerHour}px)`
                      }}
                    >
                      <div className="absolute -top-3 end-1 md:end-2 flex h-6 items-center">
                        {hourIndex !== 0 && (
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
                  ))}
                </div>
                <div
                  className="relative flex-1 border-s transition-[height] duration-200 ease-out"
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
                      const allDaySegments =
                        segmentsByDayKey.get(dayKey) ?? EMPTY_SEGMENTS;
                      const visibleDaySegments =
                        stableVisibleSegmentsByDayKey.get(dayKey) ??
                        EMPTY_SEGMENTS;
                      const timelineDay = rangeTimelineDays[dayIndex] ?? day;
                      const isResizeTarget =
                        dragType === 'resize' &&
                        resizingEventId !== null &&
                        visibleDaySegments.some(
                          (segment) => segment.id === resizingEventId
                        );
                      const columnResizeDeltaMinutes = isResizeTarget
                        ? resizeDeltaMinutes
                        : 0;
                      const isResizeTopTarget =
                        dragType === 'resize-top' &&
                        resizingTopEventId !== null &&
                        visibleDaySegments.some(
                          (segment) => segment.id === resizingTopEventId
                        );
                      const columnResizeTopDeltaMinutes = isResizeTopTarget
                        ? resizeTopDeltaMinutes
                        : 0;

                      return (
                        <RangeDayColumn
                          key={day.toISOString()}
                          day={day}
                          timelineDay={timelineDay}
                          hours={hours}
                          allSegments={allDaySegments}
                          visibleSegments={visibleDaySegments}
                          workingHours={calendar.workingHours}
                          timeZone={selectedTimeZone}
                          firstHour={earliestEventHour}
                          lastHour={latestEventHour}
                          patientsCount={calendar.patientsCount ?? 0}
                          activeEventId={activeEvent?.id ?? null}
                          dragType={dragType}
                          resizingEventId={resizingEventId}
                          resizeDeltaMinutes={columnResizeDeltaMinutes}
                          resizingTopEventId={resizingTopEventId}
                          resizeTopDeltaMinutes={columnResizeTopDeltaMinutes}
                          disableDragDrop={calendar.disableDragDrop}
                          onTimeSlotClick={handleTimeSlotClick}
                          pixelsPerHour={pixelsPerHour}
                        />
                      );
                    })}
                  </div>
                  <RangeDropOverlayLayer
                    activeEvent={activeEvent}
                    dragType={dragType}
                    rangeDayWindows={rangeDayWindows}
                    gridStyle={gridStyle}
                    snappedDeltaMinutesRef={snappedDeltaMinutesRef}
                    dayOffsetRef={dayOffsetRef}
                    hasDragConflictRef={hasDragConflictRef}
                    firstHour={earliestEventHour}
                    lastHour={latestEventHour}
                    timeZone={selectedTimeZone}
                  />
                  <CalendarTimeline
                    firstVisibleHour={earliestEventHour}
                    lastVisibleHour={latestEventHour}
                    days={rangeTimelineDays}
                    timeZone={selectedTimeZone}
                  />
                </div>
              </div>
            </div>
          </ScrollArea>
          <VerticalScrollHints
            showAbove={hasAnyAbove}
            showBelow={hasAnyBelow}
            bottomOffset="1rem"
          />
        </div>
      </div>
    </>
  );
}

export const CalendarRangeView = memo(CalendarRangeViewInner);
