import {
  memo,
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  type MutableRefObject
} from 'react';
import { createPortal } from 'react-dom';
import type {
  CalendarDoctor,
  CalendarEvent
} from '@/@types/common/big-calendar';
import { addMinutes, parseISO } from 'date-fns';
import { ar, enUS } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';
import { useCalendarContext } from '@/components/common/big-calendar/calendar-context';
import { CalendarTimeline } from '@/components/common/big-calendar/shared/calendar-timeline';
import { HorizontalScrollHints } from '@/components/common/big-calendar/shared/horizontal-scroll-hints';
import {
  useColumnOverflow,
  useHorizontalColumnOverflow
} from '@/components/common/big-calendar/shared/overflow-indicators';
import { VerticalScrollHints } from '@/components/common/big-calendar/shared/vertical-scroll-hints';
import { DoctorViewColumnsGrid } from '@/components/common/big-calendar/views/doctor-view/calendar-doctor-view/doctor-view-columns-grid';
import { DoctorViewEmptyState } from '@/components/common/big-calendar/views/doctor-view/calendar-doctor-view/doctor-view-empty-state';
import { DoctorViewStickyHeader } from '@/components/common/big-calendar/views/doctor-view/calendar-doctor-view/doctor-view-sticky-header';
import { DoctorViewTimeGutter } from '@/components/common/big-calendar/views/doctor-view/calendar-doctor-view/doctor-view-time-gutter';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { useDoctorViewDnd } from '@/hooks/common/big-calendar/doctor-view-dnd';
import { useDoctorViewLayout } from '@/hooks/common/big-calendar/doctor-view-layout';
import { getVisibleHours } from '@/utils/common/big-calendar';
import type { CalendarEventRenderSegment } from '@/utils/common/big-calendar-segments';
import {
  buildDayWindowsForDates,
  buildEventRenderSegments
} from '@/utils/common/big-calendar-segments';
import {
  eventIntersectsMinuteWindow,
  getVisibleMinuteWindow
} from '@/utils/common/big-calendar-virtualization';
import { cn } from '@/utils/common/cn';
import {
  createDateInTimeZone,
  getTimePartsInTimeZone,
  getWeekdayIndexInTimeZone
} from '@/utils/common/time-zone';

const TIME_COLUMN_WIDTH = 72;
const DOCTOR_HEADER_HEIGHT = 56;
const EMPTY_DOCTORS: CalendarDoctor[] = [];
const EMPTY_EVENTS: CalendarEvent[] = [];
const EMPTY_SEGMENTS: CalendarEventRenderSegment[] = [];

function pushMap<K, V>(map: Map<K, V[]>, key: K, value: V) {
  const bucket = map.get(key);
  if (bucket) bucket.push(value);
  else map.set(key, [value]);
}

function stabilizeVisibleSegmentsByDoctor(
  visible: Map<string, CalendarEventRenderSegment[]>,
  previousRef: MutableRefObject<Map<string, CalendarEventRenderSegment[]>>
): Map<string, CalendarEventRenderSegment[]> {
  const previous = previousRef.current;
  const result = new Map<string, CalendarEventRenderSegment[]>();
  let hasChanges = false;

  for (const [doctorId, segments] of visible) {
    const prevSegments = previous.get(doctorId);
    if (prevSegments?.length === segments.length) {
      const sameSegments = segments.every((segment, index) => {
        const prev = prevSegments[index];
        if (!prev) return false;
        if (prev === segment) return true;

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
        result.set(doctorId, prevSegments);
        continue;
      }
    }
    hasChanges = true;
    result.set(doctorId, segments);
  }

  for (const doctorId of previous.keys()) {
    if (!visible.has(doctorId)) hasChanges = true;
  }

  if (!hasChanges && result.size === previous.size) return previous;

  previousRef.current = result;

  return result;
}

const CalendarDoctorViewInner = function CalendarDoctorViewInner() {
  const { i18n } = useTranslation();
  const calendar = useCalendarContext();
  const pixelsPerHour = calendar.pixelsPerHour;
  const containerRef = useRef<HTMLDivElement>(null);
  const stickyHeaderRef = useRef<HTMLDivElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const lastScrollToNowTargetRef = useRef<{
    key: string | number | undefined;
    timeZone: string;
  } | null>(null);
  const previousVisibleSegmentsByDoctorIdRef = useRef<
    Map<string, CalendarEventRenderSegment[]>
  >(new Map());

  const locale = i18n.language === 'ar' ? ar : enUS;
  const isRtlLayout = i18n.dir() === 'rtl';
  const selectedTimeZone = calendar.timeZone;
  const doctors = calendar.doctors ?? EMPTY_DOCTORS;
  const visibleDoctorIds = useMemo(
    () => new Set(doctors.map((doctor) => doctor.id)),
    [doctors]
  );
  const selectedDate = calendar.selectedDate;
  const selectedDateParts = useMemo(
    () => ({
      year: selectedDate.getFullYear(),
      month: selectedDate.getMonth() + 1,
      day: selectedDate.getDate()
    }),
    [selectedDate]
  );
  const selectedDateInTimeZone = useMemo(
    () =>
      createDateInTimeZone(
        { ...selectedDateParts, hour: 12, minute: 0 },
        selectedTimeZone
      ),
    [selectedDateParts, selectedTimeZone]
  );
  const selectedDayWindow = useMemo(
    () => buildDayWindowsForDates([selectedDate], selectedTimeZone)[0] ?? null,
    [selectedDate, selectedTimeZone]
  );
  const selectedDayIndex = useMemo(
    () => getWeekdayIndexInTimeZone(selectedDateInTimeZone, selectedTimeZone),
    [selectedDateInTimeZone, selectedTimeZone]
  );

  const layout = useDoctorViewLayout({
    scrollAreaRef,
    containerRef,
    doctorCount: doctors.length
  });

  const dnd = useDoctorViewDnd({
    pixelsPerHour,
    isRtlLayout,
    viewportElement: layout.viewportElement,
    columnWidth: layout.columnWidth,
    doctors,
    onEventDoctorChange: calendar.onEventDoctorChange,
    setTargetDoctorId: calendar.setTargetDoctorId
  });

  const doctorViewEvents = useMemo(() => {
    if (!selectedDayWindow) return EMPTY_EVENTS;

    return calendar.events.filter((event) => {
      if (!event.dentistId || !visibleDoctorIds.has(event.dentistId)) {
        return false;
      }

      const eventStart = parseISO(event.startDate);
      const eventEnd = parseISO(event.endDate);

      return (
        eventStart < selectedDayWindow.end && eventEnd > selectedDayWindow.start
      );
    });
  }, [calendar.events, selectedDayWindow, visibleDoctorIds]);

  const { hours, earliestEventHour } = useMemo(
    () =>
      getVisibleHours(
        calendar.visibleHours,
        doctorViewEvents,
        selectedTimeZone
      ),
    [calendar.visibleHours, doctorViewEvents, selectedTimeZone]
  );

  const visibleHoursEndExclusive = hours.at(-1)! + 1;
  const totalRowsHeight = hours.length * pixelsPerHour;
  const totalColumnsWidth = doctors.length * layout.columnWidth;
  const columnOffsetMultiplier = isRtlLayout ? -1 : 1;
  const rowViewportHeight = Math.max(
    0,
    layout.scrollState.viewportHeight - DOCTOR_HEADER_HEIGHT
  );
  const visibleMinuteWindow = useMemo(
    () =>
      getVisibleMinuteWindow(
        layout.scrollState.scrollTop,
        rowViewportHeight,
        earliestEventHour,
        0,
        pixelsPerHour
      ),
    [
      earliestEventHour,
      rowViewportHeight,
      layout.scrollState.scrollTop,
      pixelsPerHour
    ]
  );

  const sourceEventById = useMemo(
    () => new Map(doctorViewEvents.map((event) => [event.id, event] as const)),
    [doctorViewEvents]
  );

  const previewDoctorViewEvents = useMemo(() => {
    if (
      dnd.dragType === 'move' &&
      dnd.activeEvent !== null &&
      dnd.movePreview.dragOverDoctorId !== null
    ) {
      const activeId = dnd.activeEvent.id;
      const targetDoctorId = dnd.movePreview.dragOverDoctorId;

      return doctorViewEvents.map((event) =>
        event.id === activeId
          ? { ...event, dentistId: targetDoctorId }
          : event
      );
    }

    if (
      dnd.dragType === 'resize' &&
      dnd.resizingEventId !== null &&
      dnd.resizeDeltaMinutes !== 0
    ) {
      return doctorViewEvents.map((event) => {
        if (event.id !== dnd.resizingEventId) return event;

        return {
          ...event,
          endDate: addMinutes(
            parseISO(event.endDate),
            dnd.resizeDeltaMinutes
          ).toISOString()
        };
      });
    }

    if (
      dnd.dragType === 'resize-top' &&
      dnd.resizingTopEventId !== null &&
      dnd.resizeTopDeltaMinutes !== 0
    ) {
      return doctorViewEvents.map((event) => {
        if (event.id !== dnd.resizingTopEventId) return event;

        return {
          ...event,
          startDate: addMinutes(
            parseISO(event.startDate),
            dnd.resizeTopDeltaMinutes
          ).toISOString()
        };
      });
    }

    return doctorViewEvents;
  }, [
    doctorViewEvents,
    dnd.activeEvent,
    dnd.dragType,
    dnd.movePreview.dragOverDoctorId,
    dnd.resizeDeltaMinutes,
    dnd.resizeTopDeltaMinutes,
    dnd.resizingEventId,
    dnd.resizingTopEventId
  ]);

  const forcedEventIds = useMemo(() => {
    const result = new Set<CalendarEvent['id']>();
    if (dnd.activeEvent) result.add(dnd.activeEvent.id);
    if (dnd.resizingEventId !== null) result.add(dnd.resizingEventId);
    if (dnd.resizingTopEventId !== null) result.add(dnd.resizingTopEventId);

    return result;
  }, [dnd.activeEvent, dnd.resizingEventId, dnd.resizingTopEventId]);

  const eventsByDoctorId = useMemo(() => {
    const result = new Map<string, CalendarEvent[]>();
    for (const event of doctorViewEvents) {
      const dentistId = event.dentistId;
      if (dentistId) pushMap(result, dentistId, event);
    }

    return result;
  }, [doctorViewEvents]);

  const doctorRenderSegments = useMemo(() => {
    if (!selectedDayWindow) return EMPTY_SEGMENTS;

    return buildEventRenderSegments(
      previewDoctorViewEvents,
      [selectedDayWindow],
      selectedTimeZone,
      sourceEventById
    );
  }, [
    previewDoctorViewEvents,
    selectedDayWindow,
    selectedTimeZone,
    sourceEventById
  ]);

  const { segmentsByDoctorId, visibleSegmentsByDoctorId } = useMemo(() => {
    const all = new Map<string, CalendarEventRenderSegment[]>();
    const visible = new Map<string, CalendarEventRenderSegment[]>();

    for (const segment of doctorRenderSegments) {
      const dentistId = segment.doctorId;
      if (!dentistId) continue;

      pushMap(all, dentistId, segment);

      if (
        calendar.isZooming ||
        forcedEventIds.has(segment.id) ||
        eventIntersectsMinuteWindow(
          segment.startMinutes,
          segment.endMinutes,
          visibleMinuteWindow.start,
          visibleMinuteWindow.end
        )
      ) {
        pushMap(visible, dentistId, segment);
      }
    }

    return { segmentsByDoctorId: all, visibleSegmentsByDoctorId: visible };
  }, [
    calendar.isZooming,
    doctorRenderSegments,
    forcedEventIds,
    visibleMinuteWindow.end,
    visibleMinuteWindow.start
  ]);

  const stableVisibleSegmentsByDoctorId = useMemo(
    () =>
      stabilizeVisibleSegmentsByDoctor(
        visibleSegmentsByDoctorId,
        previousVisibleSegmentsByDoctorIdRef
      ),
    [visibleSegmentsByDoctorId]
  );

  const doctorsWithNoVisits = useMemo(() => {
    const result = new Set<string>();
    for (const doctor of doctors) {
      if (!eventsByDoctorId.get(doctor.id)?.length) result.add(doctor.id);
    }

    return result;
  }, [doctors, eventsByDoctorId]);

  const { hasAnyAbove, hasAnyBelow } = useColumnOverflow({
    scrollAreaRef,
    eventsByColumnId: segmentsByDoctorId,
    earliestEventHour,
    headerOffset: DOCTOR_HEADER_HEIGHT,
    pixelsPerHour
  });

  const { hasAnyLeft, hasAnyRight } = useHorizontalColumnOverflow({
    scrollAreaRef,
    doctors,
    eventsByColumnId: eventsByDoctorId,
    columnWidth: layout.columnWidth,
    stickyColumnWidth: TIME_COLUMN_WIDTH,
    isRtl: isRtlLayout
  });

  const handleTimeSlotClick = useCallback(
    (doctorId: string, hour: number, minute: number) => {
      const selectedInstant = createDateInTimeZone(
        { ...selectedDateParts, hour, minute },
        selectedTimeZone
      );

      calendar.onTimeSlotWithDoctorPress?.(
        selectedInstant,
        selectedInstant.getHours(),
        selectedInstant.getMinutes(),
        doctorId
      );
    },
    [calendar.onTimeSlotWithDoctorPress, selectedDateParts, selectedTimeZone]
  );

  const handleTimeSlotRangeSelect = useCallback(
    (doctorId: string, startMinute: number, endMinute: number) => {
      calendar.onTimeSlotRangeWithDoctorSelect?.(
        createDateInTimeZone(
          {
            ...selectedDateParts,
            hour: Math.floor(startMinute / 60),
            minute: startMinute % 60
          },
          selectedTimeZone
        ),
        createDateInTimeZone(
          {
            ...selectedDateParts,
            hour: Math.floor(endMinute / 60),
            minute: endMinute % 60
          },
          selectedTimeZone
        ),
        doctorId
      );
    },
    [
      calendar.onTimeSlotRangeWithDoctorSelect,
      selectedDateParts,
      selectedTimeZone
    ]
  );

  const canCreateInDoctorColumn = useCallback(
    (doctorId: string) => {
      if (!calendar.onTimeSlotWithDoctorPress) return false;

      return calendar.canCreateInDoctorColumn?.(doctorId) ?? true;
    },
    [calendar.canCreateInDoctorColumn, calendar.onTimeSlotWithDoctorPress]
  );

  useLayoutEffect(() => {
    if (!layout.viewportElement || !selectedTimeZone) return;

    const previousTarget = lastScrollToNowTargetRef.current;
    if (
      previousTarget !== null &&
      previousTarget.key === calendar.scrollToCurrentTimeKey &&
      previousTarget.timeZone === selectedTimeZone
    ) {
      return;
    }

    const nowParts = getTimePartsInTimeZone(new Date(), selectedTimeZone);
    const targetMinutes = nowParts.hour * 60 + nowParts.minute;
    const firstVisibleMinute = earliestEventHour * 60;
    const minutesFromTop = Math.max(0, targetMinutes - firstVisibleMinute);
    const vpHeight = Math.max(
      0,
      layout.viewportElement.clientHeight - DOCTOR_HEADER_HEIGHT
    );
    const targetScrollTop =
      (minutesFromTop / 60) * pixelsPerHour - vpHeight / 2;
    const maxScrollTop = Math.max(
      0,
      layout.viewportElement.scrollHeight - layout.viewportElement.clientHeight
    );

    layout.viewportElement.scrollTop = Math.min(
      maxScrollTop,
      Math.max(0, targetScrollTop)
    );
    layout.syncScrollState();
    lastScrollToNowTargetRef.current = {
      key: calendar.scrollToCurrentTimeKey,
      timeZone: selectedTimeZone
    };
  }, [
    calendar.scrollToCurrentTimeKey,
    earliestEventHour,
    layout.syncScrollState,
    layout.viewportElement,
    pixelsPerHour,
    selectedTimeZone
  ]);

  if (doctors.length === 0) {
    return <DoctorViewEmptyState />;
  }

  const stickyHeaderDragShieldRect =
    dnd.activeEvent && stickyHeaderRef.current
      ? stickyHeaderRef.current.getBoundingClientRect()
      : null;

  return (
    <div
      ref={containerRef}
      className={cn(
        'flex h-full min-h-0 flex-col overflow-hidden [contain:layout]',
        calendar.classNames?.doctorView
      )}
    >
      <div className="relative flex-1 min-h-0 overflow-hidden">
        <ScrollArea className="h-full" ref={scrollAreaRef} type="always">
          <div
            className="flex flex-col"
            style={{
              minWidth: `${TIME_COLUMN_WIDTH + totalColumnsWidth}px`
            }}
          >
            <DoctorViewStickyHeader
              headerRef={stickyHeaderRef}
              timeColumnWidth={TIME_COLUMN_WIDTH}
              totalColumnsWidth={totalColumnsWidth}
              doctors={doctors}
              eventsByDoctorId={eventsByDoctorId}
              columnWidth={layout.columnWidth}
              isRtl={isRtlLayout}
              timeZone={calendar.timeZone}
              onTimeZoneChange={calendar.setTimeZone}
            />
            <div className="relative flex" data-calendar-zoom-content>
              <DoctorViewTimeGutter
                hours={hours}
                pixelsPerHour={pixelsPerHour}
                totalRowsHeight={totalRowsHeight}
                columnWidth={TIME_COLUMN_WIDTH}
                locale={locale}
              />
              <DoctorViewColumnsGrid
                doctors={doctors}
                hours={hours}
                totalRowsHeight={totalRowsHeight}
                totalColumnsWidth={totalColumnsWidth}
                columnWidth={layout.columnWidth}
                columnOffsetMultiplier={columnOffsetMultiplier}
                pixelsPerHour={pixelsPerHour}
                selectedTimeZone={selectedTimeZone}
                selectedDayIndex={selectedDayIndex}
                selectedDayWindow={selectedDayWindow}
                workingHours={calendar.workingHours}
                disableDragDrop={calendar.disableDragDrop}
                segmentsByDoctorId={segmentsByDoctorId}
                stableVisibleSegmentsByDoctorId={
                  stableVisibleSegmentsByDoctorId
                }
                doctorsWithNoVisits={doctorsWithNoVisits}
                activeEvent={dnd.activeEvent}
                dragType={dnd.dragType}
                resizingEventId={dnd.resizingEventId}
                resizeDeltaMinutes={dnd.resizeDeltaMinutes}
                resizingTopEventId={dnd.resizingTopEventId}
                resizeTopDeltaMinutes={dnd.resizeTopDeltaMinutes}
                snappedDeltaMinutesRef={dnd.snappedDeltaMinutesRef}
                hasDragConflictRef={dnd.hasDragConflictRef}
                dragOverDoctorIdRef={dnd.dragOverDoctorIdRef}
                canCreateInDoctorColumn={canCreateInDoctorColumn}
                onTimeSlotClick={handleTimeSlotClick}
                onTimeSlotRangeSelect={
                  calendar.onTimeSlotRangeWithDoctorSelect
                    ? handleTimeSlotRangeSelect
                    : undefined
                }
              />
              <CalendarTimeline
                firstVisibleHour={earliestEventHour}
                lastVisibleHour={visibleHoursEndExclusive}
                days={[selectedDateInTimeZone]}
                timeZone={selectedTimeZone}
                markerStickyOffsetPx={TIME_COLUMN_WIDTH}
                lineStickyOffsetPx={TIME_COLUMN_WIDTH}
              />
            </div>
          </div>
          {stickyHeaderDragShieldRect &&
            createPortal(
              <div
                className="pointer-events-none fixed z-41 overflow-hidden bg-background"
                style={{
                  top: stickyHeaderDragShieldRect.top,
                  left: stickyHeaderDragShieldRect.left,
                  width: stickyHeaderDragShieldRect.width,
                  height: stickyHeaderDragShieldRect.height
                }}
              >
                <DoctorViewStickyHeader
                  timeColumnWidth={TIME_COLUMN_WIDTH}
                  totalColumnsWidth={totalColumnsWidth}
                  doctors={doctors}
                  eventsByDoctorId={eventsByDoctorId}
                  columnWidth={layout.columnWidth}
                  isRtl={isRtlLayout}
                  timeZone={calendar.timeZone}
                  onTimeZoneChange={calendar.setTimeZone}
                />
              </div>,
              document.body
            )}
          <ScrollBar orientation="horizontal" />
          <ScrollBar orientation="vertical" />
        </ScrollArea>
        <VerticalScrollHints
          showAbove={hasAnyAbove}
          showBelow={hasAnyBelow}
          topOffset="4.5rem"
          bottomOffset="1rem"
        />
        <HorizontalScrollHints
          showLeft={hasAnyLeft}
          showRight={hasAnyRight}
          leftOffset={isRtlLayout ? '0.5rem' : `${TIME_COLUMN_WIDTH + 8}px`}
          rightOffset={isRtlLayout ? `${TIME_COLUMN_WIDTH + 8}px` : '0.5rem'}
          topOffset={`${DOCTOR_HEADER_HEIGHT}px`}
        />
      </div>
    </div>
  );
};

export const CalendarDoctorView = memo(CalendarDoctorViewInner);
