import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CalendarEvent } from '@/@types/common/big-calendar';
import { addDays, addMinutes, parseISO } from 'date-fns';
import { ar, enUS } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';
import { useCalendarContext } from '@/components/common/big-calendar/calendar-context';
import { useColumnOverflow } from '@/components/common/big-calendar/shared/overflow-indicators';
import { VerticalScrollHints } from '@/components/common/big-calendar/shared/vertical-scroll-hints';
import { RangeViewCompactNotice } from '@/components/common/big-calendar/views/range-view/calendar-range-view/range-view-compact-notice';
import { RangeViewGridBody } from '@/components/common/big-calendar/views/range-view/calendar-range-view/range-view-grid-body';
import { RangeViewHeader } from '@/components/common/big-calendar/views/range-view/calendar-range-view/range-view-header';
import { RangeViewTimeGutter } from '@/components/common/big-calendar/views/range-view/calendar-range-view/range-view-time-gutter';
import { useRangeViewDnd } from '@/components/common/big-calendar/views/range-view/calendar-range-view/use-range-view-dnd';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useDirection } from '@/hooks/common/use-direction';
import {
  getRangeStartDate,
  getVisibleHours
} from '@/utils/common/big-calendar';
import type { CalendarEventRenderSegment } from '@/utils/common/big-calendar-segments';
import {
  buildDayWindowsForDates,
  buildEventRenderSegments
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
  getTimePartsInTimeZone
} from '@/utils/common/time-zone';

const VIEWPORT_SELECTOR = '[data-slot="scroll-area-viewport"]';
const SCROLL_THRESHOLD_PX = 80;
const SCROLL_THROTTLE_MS = 100;

function CalendarRangeViewInner() {
  const { i18n } = useTranslation();
  const direction = useDirection();
  const calendar = useCalendarContext();
  const locale = i18n.language === 'ar' ? ar : enUS;
  const selectedTimeZone = calendar.timeZone;
  const onTimeSlotPress = calendar.onTimeSlotPress;
  const onTimeSlotRangeSelect = calendar.onTimeSlotRangeSelect;
  const pixelsPerHour = calendar.pixelsPerHour;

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

  const dnd = useRangeViewDnd({
    pixelsPerHour,
    rangeDays: calendar.rangeDays,
    selectedTimeZone,
    workingHours: calendar.workingHours,
    gridRef,
    direction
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

  const handleTimeSlotRangeSelect = useCallback(
    (day: Date, startMinute: number, endMinute: number) => {
      const startHour = Math.floor(startMinute / 60);
      const startMin = startMinute % 60;
      const endHour = Math.floor(endMinute / 60);
      const endMin = endMinute % 60;

      const startDate = createDateInTimeZone(
        {
          year: day.getFullYear(),
          month: day.getMonth() + 1,
          day: day.getDate(),
          hour: startHour,
          minute: startMin
        },
        selectedTimeZone
      );
      const endDate = createDateInTimeZone(
        {
          year: day.getFullYear(),
          month: day.getMonth() + 1,
          day: day.getDate(),
          hour: endHour,
          minute: endMin
        },
        selectedTimeZone
      );

      onTimeSlotRangeSelect?.(startDate, endDate);
    },
    [onTimeSlotRangeSelect, selectedTimeZone]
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
      const dragging = dnd.isDraggingRef.current;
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
      dnd.dragType === 'resize' &&
      dnd.resizingEventId !== null &&
      dnd.resizeDeltaMinutes !== 0
    ) {
      return calendar.filteredEvents.map((event) => {
        if (event.id !== dnd.resizingEventId) return event;
        const originalEnd = parseISO(event.endDate);
        const nextEnd = addMinutes(originalEnd, dnd.resizeDeltaMinutes);

        return { ...event, endDate: nextEnd.toISOString() };
      });
    }

    if (
      dnd.dragType === 'resize-top' &&
      dnd.resizingTopEventId !== null &&
      dnd.resizeTopDeltaMinutes !== 0
    ) {
      return calendar.filteredEvents.map((event) => {
        if (event.id !== dnd.resizingTopEventId) return event;
        const originalStart = parseISO(event.startDate);
        const nextStart = addMinutes(originalStart, dnd.resizeTopDeltaMinutes);

        return { ...event, startDate: nextStart.toISOString() };
      });
    }

    return calendar.filteredEvents;
  }, [
    calendar.filteredEvents,
    dnd.dragType,
    dnd.resizeDeltaMinutes,
    dnd.resizeTopDeltaMinutes,
    dnd.resizingEventId,
    dnd.resizingTopEventId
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
    if (segments.length === 0) return null;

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
    if (hasScrolledToNow.current || !viewportElement) return;
    if (initialVisitStartMinutes === null && calendar.events.length === 0)
      return;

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
    if (dnd.activeEvent) result.add(dnd.activeEvent.id);
    if (dnd.resizingEventId !== null) result.add(dnd.resizingEventId);
    if (dnd.resizingTopEventId !== null) result.add(dnd.resizingTopEventId);

    return result;
  }, [dnd.activeEvent, dnd.resizingEventId, dnd.resizingTopEventId]);

  const visibleSegmentsByDayKey = useMemo(() => {
    const result = new Map<string, CalendarEventRenderSegment[]>();
    for (const dayKey of rangeDateKeys) {
      const daySegments = segmentsByDayKey.get(dayKey) ?? [];
      const visibleSegments = daySegments.filter((segment) => {
        if (forcedEventIds.has(segment.id)) return true;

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
          if (previousSegment === segment) return true;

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

    if (!hasChanges && result.size === previous.size) return previous;

    previousVisibleSegmentsByDayKeyRef.current = result;

    return result;
  }, [visibleSegmentsByDayKey]);

  return (
    <>
      {showCompactNotice && <RangeViewCompactNotice />}
      <div
        className={cn(
          showCompactNotice
            ? 'hidden h-full min-h-0 flex-col overflow-hidden sm:flex'
            : 'flex h-full min-h-0 flex-col overflow-hidden',
          viewClassName
        )}
      >
        <RangeViewHeader
          rangeDates={rangeDates}
          rangeDateKeys={rangeDateKeys}
          todayKey={todayKey}
          gridStyle={gridStyle}
          locale={locale}
          timeZone={calendar.timeZone}
          onTimeZoneChange={calendar.setTimeZone}
        />
        <div className="relative flex-1 min-h-0">
          <ScrollArea ref={scrollAreaRef} className="h-full" type="always">
            <div className="flex flex-col">
              <div className="flex overflow-hidden">
                <RangeViewTimeGutter
                  hours={hours}
                  pixelsPerHour={pixelsPerHour}
                  totalRowsHeight={totalRowsHeight}
                  locale={locale}
                />
                <RangeViewGridBody
                  gridRef={gridRef}
                  gridStyle={gridStyle}
                  totalRowsHeight={totalRowsHeight}
                  rangeDates={rangeDates}
                  rangeDateKeys={rangeDateKeys}
                  rangeTimelineDays={rangeTimelineDays}
                  rangeDayWindows={rangeDayWindows}
                  segmentsByDayKey={segmentsByDayKey}
                  stableVisibleSegmentsByDayKey={stableVisibleSegmentsByDayKey}
                  hours={hours}
                  earliestEventHour={earliestEventHour}
                  latestEventHour={latestEventHour}
                  pixelsPerHour={pixelsPerHour}
                  selectedTimeZone={selectedTimeZone}
                  workingHours={calendar.workingHours}
                  patientsCount={calendar.patientsCount ?? 0}
                  disableDragDrop={calendar.disableDragDrop ?? false}
                  activeEvent={dnd.activeEvent}
                  dragType={dnd.dragType}
                  resizingEventId={dnd.resizingEventId}
                  resizeDeltaMinutes={dnd.resizeDeltaMinutes}
                  resizingTopEventId={dnd.resizingTopEventId}
                  resizeTopDeltaMinutes={dnd.resizeTopDeltaMinutes}
                  snappedDeltaMinutesRef={dnd.snappedDeltaMinutesRef}
                  dayOffsetRef={dnd.dayOffsetRef}
                  hasDragConflictRef={dnd.hasDragConflictRef}
                  onTimeSlotClick={handleTimeSlotClick}
                  onTimeSlotRangeSelect={
                    onTimeSlotRangeSelect
                      ? handleTimeSlotRangeSelect
                      : undefined
                  }
                />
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
