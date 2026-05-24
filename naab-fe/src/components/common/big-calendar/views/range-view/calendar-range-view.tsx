import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import type { CalendarEvent } from '@/@types/common/big-calendar';
import { addDays, addMinutes, parseISO } from 'date-fns';
import { ar, enUS } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';
import { useCalendarContext } from '@/components/common/big-calendar/calendar-context';
import { CalendarTimeline } from '@/components/common/big-calendar/shared/calendar-timeline';
import { useColumnOverflow } from '@/components/common/big-calendar/shared/overflow-indicators';
import { VerticalScrollHints } from '@/components/common/big-calendar/shared/vertical-scroll-hints';
import { RangeViewCompactNotice } from '@/components/common/big-calendar/views/range-view/calendar-range-view/range-view-compact-notice';
import { RangeViewGridBody } from '@/components/common/big-calendar/views/range-view/calendar-range-view/range-view-grid-body';
import { RangeViewHeader } from '@/components/common/big-calendar/views/range-view/calendar-range-view/range-view-header';
import { RangeViewTimeGutter } from '@/components/common/big-calendar/views/range-view/calendar-range-view/range-view-time-gutter';
import { useRangeViewDnd } from '@/components/common/big-calendar/views/range-view/calendar-range-view/use-range-view-dnd';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useDirection } from '@/hooks/common/direction';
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

function instantOnCalendarDay(
  day: Date,
  timeZone: string,
  hour: number,
  minute: number
) {
  return createDateInTimeZone(
    {
      year: day.getFullYear(),
      month: day.getMonth() + 1,
      day: day.getDate(),
      hour,
      minute
    },
    timeZone
  );
}

function CalendarRangeViewInner() {
  const { i18n } = useTranslation();
  const direction = useDirection();
  const calendar = useCalendarContext();
  const locale = i18n.language === 'ar' ? ar : enUS;
  const selectedTimeZone = calendar.timeZone;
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
  const previousVisibleSegmentsByDayKeyRef = useRef<
    Map<string, CalendarEventRenderSegment[]>
  >(new Map());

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
      rangeDates.map((day) => instantOnCalendarDay(day, selectedTimeZone, 12, 0)),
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
  const totalRowsHeight = hours.length * pixelsPerHour;

  const handleTimeSlotClick = useCallback(
    (day: Date, hour: number, minute: number) => {
      const selectedInstant = instantOnCalendarDay(
        day,
        selectedTimeZone,
        hour,
        minute
      );
      calendar.onTimeSlotPress?.(
        selectedInstant,
        selectedInstant.getHours(),
        selectedInstant.getMinutes()
      );
    },
    [calendar.onTimeSlotPress, selectedTimeZone]
  );

  const handleTimeSlotRangeSelect = useCallback(
    (day: Date, startMinute: number, endMinute: number) => {
      calendar.onTimeSlotRangeSelect?.(
        instantOnCalendarDay(
          day,
          selectedTimeZone,
          Math.floor(startMinute / 60),
          startMinute % 60
        ),
        instantOnCalendarDay(
          day,
          selectedTimeZone,
          Math.floor(endMinute / 60),
          endMinute % 60
        )
      );
    },
    [calendar.onTimeSlotRangeSelect, selectedTimeZone]
  );

  useLayoutEffect(() => {
    const scrollArea = scrollAreaRef.current;
    if (!scrollArea) {
      setViewportElement(null);

      return;
    }

    const viewport = scrollArea.querySelector<HTMLElement>(VIEWPORT_SELECTOR);
    setViewportElement(viewport ?? null);
    if (!viewport) return;

    let lastScrollUpdate = 0;
    const runScrollUpdate = () => {
      const next = {
        scrollTop: viewport.scrollTop,
        viewportHeight: viewport.clientHeight
      };
      const previous = scrollStateRef.current;
      const scrollDelta = Math.abs(next.scrollTop - previous.scrollTop);
      const viewportChanged = previous.viewportHeight !== next.viewportHeight;
      const now = Date.now();
      if (
        !dnd.isDraggingRef.current &&
        scrollDelta < SCROLL_THRESHOLD_PX &&
        !viewportChanged &&
        now - lastScrollUpdate < SCROLL_THROTTLE_MS
      ) {
        return;
      }
      if (
        previous.scrollTop === next.scrollTop &&
        previous.viewportHeight === next.viewportHeight
      ) {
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
  }, [dnd.isDraggingRef]);

  useEffect(() => {
    hasScrolledToNow.current = false;
  }, [selectedTimeZone]);

  const visibleMinuteWindow = useMemo(
    () =>
      getVisibleMinuteWindow(
        scrollState.scrollTop,
        scrollState.viewportHeight,
        earliestEventHour,
        EVENT_WINDOW_OVERSCAN_MINUTES,
        pixelsPerHour
      ),
    [
      earliestEventHour,
      scrollState.scrollTop,
      scrollState.viewportHeight,
      pixelsPerHour
    ]
  );

  const previewEvents = useMemo(() => {
    const events = calendar.filteredEvents;
    if (
      dnd.dragType === 'resize' &&
      dnd.resizingEventId !== null &&
      dnd.resizeDeltaMinutes !== 0
    ) {
      return events.map((event) =>
        event.id !== dnd.resizingEventId
          ? event
          : {
              ...event,
              endDate: addMinutes(
                parseISO(event.endDate),
                dnd.resizeDeltaMinutes
              ).toISOString()
            }
      );
    }
    if (
      dnd.dragType === 'resize-top' &&
      dnd.resizingTopEventId !== null &&
      dnd.resizeTopDeltaMinutes !== 0
    ) {
      return events.map((event) =>
        event.id !== dnd.resizingTopEventId
          ? event
          : {
              ...event,
              startDate: addMinutes(
                parseISO(event.startDate),
                dnd.resizeTopDeltaMinutes
              ).toISOString()
            }
      );
    }

    return events;
  }, [
    calendar.filteredEvents,
    dnd.dragType,
    dnd.resizeDeltaMinutes,
    dnd.resizeTopDeltaMinutes,
    dnd.resizingEventId,
    dnd.resizingTopEventId
  ]);

  const sourceEventById = useMemo(
    () =>
      new Map(
        calendar.filteredEvents.map((event) => [event.id, event] as const)
      ),
    [calendar.filteredEvents]
  );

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

  const { segmentsByDayKey, visibleSegmentsByDayKey } = useMemo(() => {
    const allByDayKey = new Map<string, CalendarEventRenderSegment[]>();
    const visibleByDayKey = new Map<string, CalendarEventRenderSegment[]>();
    const { start, end } = visibleMinuteWindow;
    const isForcedEvent = (eventId: CalendarEvent['id']) =>
      dnd.activeEvent?.id === eventId ||
      dnd.resizingEventId === eventId ||
      dnd.resizingTopEventId === eventId;

    for (const segment of segments) {
      const allDaySegments = allByDayKey.get(segment.dayKey);
      if (allDaySegments) allDaySegments.push(segment);
      else allByDayKey.set(segment.dayKey, [segment]);

      if (
        calendar.isZooming ||
        isForcedEvent(segment.id) ||
        eventIntersectsMinuteWindow(
          segment.startMinutes,
          segment.endMinutes,
          start,
          end
        )
      ) {
        const visibleDaySegments = visibleByDayKey.get(segment.dayKey);
        if (visibleDaySegments) visibleDaySegments.push(segment);
        else visibleByDayKey.set(segment.dayKey, [segment]);
      }
    }

    return {
      segmentsByDayKey: allByDayKey,
      visibleSegmentsByDayKey: calendar.isZooming ? allByDayKey : visibleByDayKey
    };
  }, [
    calendar.isZooming,
    dnd.activeEvent,
    dnd.resizingEventId,
    dnd.resizingTopEventId,
    segments,
    visibleMinuteWindow.end,
    visibleMinuteWindow.start
  ]);

  const stableVisibleSegmentsByDayKey = useMemo(() => {
    const previous = previousVisibleSegmentsByDayKeyRef.current;
    const result = new Map<string, CalendarEventRenderSegment[]>();
    let hasChanges = false;

    for (const [dayKey, daySegments] of visibleSegmentsByDayKey) {
      const previousSegments = previous.get(dayKey);
      if (previousSegments && previousSegments.length === daySegments.length) {
        const sameSegments = daySegments.every((segment, index) => {
          const prev = previousSegments[index];
          if (!prev || prev === segment) return !!prev;

          return (
            prev.segmentKey === segment.segmentKey &&
            prev.startDate === segment.startDate &&
            prev.endDate === segment.endDate &&
            prev.startMinutes === segment.startMinutes &&
            prev.endMinutes === segment.endMinutes &&
            prev.event.id === segment.event.id &&
            prev.event.startDate === segment.event.startDate &&
            prev.event.endDate === segment.event.endDate &&
            prev.event.dentistId === segment.event.dentistId &&
            prev.event.status === segment.event.status &&
            prev.event.isReadOnly === segment.event.isReadOnly &&
            prev.event.invoiceStatus === segment.event.invoiceStatus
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

    if (!hasChanges) {
      if (result.size !== previous.size) hasChanges = true;
      else return previous;
    }

    previousVisibleSegmentsByDayKeyRef.current = result;

    return result;
  }, [visibleSegmentsByDayKey]);

  useEffect(() => {
    if (hasScrolledToNow.current || !viewportElement || !selectedTimeZone) {
      return;
    }

    const nowParts = getTimePartsInTimeZone(new Date(), selectedTimeZone);
    const targetMinutes = nowParts.hour * 60 + nowParts.minute;
    const minutesFromTop = Math.max(
      0,
      targetMinutes - earliestEventHour * 60
    );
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
  }, [earliestEventHour, pixelsPerHour, selectedTimeZone, viewportElement]);

  const { hasAnyAbove, hasAnyBelow } = useColumnOverflow({
    scrollAreaRef,
    eventsByColumnId: segmentsByDayKey,
    earliestEventHour,
    pixelsPerHour
  });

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
              <div
                className="relative flex overflow-hidden [--calendar-time-gutter-width:60px] md:[--calendar-time-gutter-width:72px]"
                data-calendar-zoom-content
              >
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
                    calendar.onTimeSlotRangeSelect
                      ? handleTimeSlotRangeSelect
                      : undefined
                  }
                />
                <CalendarTimeline
                  firstVisibleHour={earliestEventHour}
                  lastVisibleHour={latestEventHour}
                  days={rangeTimelineDays}
                  timeZone={selectedTimeZone}
                  markerStickyOffsetPx="var(--calendar-time-gutter-width)"
                  lineStickyOffsetPx="var(--calendar-time-gutter-width)"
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
