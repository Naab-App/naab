import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CalendarEvent } from '@/@types/common/big-calendar';
import { useDndMonitor } from '@dnd-kit/core';
import { UsersIcon } from '@phosphor-icons/react';
import { addMinutes, differenceInMinutes, format, parseISO } from 'date-fns';
import { ar, enUS } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';
import { useCalendarContext } from '@/components/common/big-calendar/calendar-context';
import { TimeZoneSelector } from '@/components/common/big-calendar/header/time-zone-selector';
import { CalendarTimeline } from '@/components/common/big-calendar/shared/calendar-timeline';
import { HorizontalScrollHints } from '@/components/common/big-calendar/shared/horizontal-scroll-hints';
import {
  useColumnOverflow,
  useHorizontalColumnOverflow
} from '@/components/common/big-calendar/shared/overflow-indicators';
import { VerticalScrollHints } from '@/components/common/big-calendar/shared/vertical-scroll-hints';
import { DoctorColumn } from '@/components/common/big-calendar/views/doctor-view/doctor-column';
import { ActiveDropOverlayLayer } from '@/components/common/big-calendar/views/doctor-view/doctor-drop-overlay';
import { DoctorHeaderRow } from '@/components/common/big-calendar/views/doctor-view/doctor-header-row';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import {
  MINUTES_PER_SNAP,
  calculateSnappedMoveMinutes,
  calculateSnappedResizeMinutes,
  calculateSnappedResizeTopMinutes,
  getConflictingEvents,
  getMaxResizeEndTime,
  getMinResizeStartTime,
  getVisibleHours
} from '@/utils/common/big-calendar';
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
const MIN_COLUMN_WIDTH = 240;
const DOCTOR_HEADER_HEIGHT = 56;
const DOCTOR_EVENT_WINDOW_OVERSCAN_MINUTES = 0;
const VIEWPORT_SELECTOR = '[data-slot="scroll-area-viewport"]';
const SCROLL_THRESHOLD_PX = 80;
const SCROLL_THROTTLE_MS = 100;
const EMPTY_EVENTS: CalendarEvent[] = [];
const EMPTY_SEGMENTS: CalendarEventRenderSegment[] = [];

const CalendarDoctorViewInner = function CalendarDoctorViewInner() {
  const { t, i18n } = useTranslation();
  useBreakpoint();
  const calendar = useCalendarContext();
  const pixelsPerHour = calendar.pixelsPerHour;
  const containerRef = useRef<HTMLDivElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const hasScrolledToNow = useRef(false);
  const [columnWidth, setColumnWidth] = useState(MIN_COLUMN_WIDTH);
  const [activeEvent, setActiveEvent] = useState<CalendarEvent | null>(null);
  const [dragType, setDragType] = useState<
    'move' | 'resize' | 'resize-top' | null
  >(null);
  const snappedDeltaMinutesRef = useRef(0);
  const hasDragConflictRef = useRef(false);
  const [resizingEventId, setResizingEventId] = useState<
    CalendarEvent['id'] | null
  >(null);
  const [resizeDeltaMinutes, setResizeDeltaMinutes] = useState(0);
  const [resizingTopEventId, setResizingTopEventId] = useState<
    CalendarEvent['id'] | null
  >(null);
  const [resizeTopDeltaMinutes, setResizeTopDeltaMinutes] = useState(0);
  const dragOverDoctorIdRef = useRef<string | null>(null);
  const [viewportElement, setViewportElement] = useState<HTMLElement | null>(
    null
  );
  const [scrollState, setScrollState] = useState({
    scrollTop: 0,
    viewportHeight: 0
  });
  const scrollStateRef = useRef(scrollState);
  const lastPointerXRef = useRef<number | null>(null);
  const isDraggingRef = useRef(false);

  const locale = i18n.language === 'ar' ? ar : enUS;
  const isRtlLayout = i18n.dir() === 'rtl';
  const selectedTimeZone = calendar.timeZone;
  const allDoctors = useMemo(() => calendar.doctors ?? [], [calendar.doctors]);
  const doctors = allDoctors;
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
        {
          ...selectedDateParts,
          hour: 12,
          minute: 0
        },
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
  const timelineDays = useMemo(
    () => [selectedDateInTimeZone],
    [selectedDateInTimeZone]
  );
  const onTimeSlotWithDoctorPress = calendar.onTimeSlotWithDoctorPress;
  const onEventDoctorChange = calendar.onEventDoctorChange;
  const setTargetDoctorId = calendar.setTargetDoctorId;
  const canCreateInDoctorColumnRule = calendar.canCreateInDoctorColumn;

  const calculateSnappedMinutes = useCallback(
    (deltaY: number, originalStartDate: Date): number => {
      return calculateSnappedMoveMinutes(
        deltaY,
        originalStartDate,
        pixelsPerHour
      );
    },
    [pixelsPerHour]
  );

  const calculateResizeMinutes = useCallback(
    (deltaY: number, event: CalendarEvent | null): number => {
      if (!event) {
        const rawMinutes = (deltaY / pixelsPerHour) * 60;

        return Math.round(rawMinutes / MINUTES_PER_SNAP) * MINUTES_PER_SNAP;
      }
      const startDate = parseISO(event.startDate);
      const endDate = parseISO(event.endDate);

      return calculateSnappedResizeMinutes(
        deltaY,
        endDate,
        startDate,
        pixelsPerHour
      );
    },
    [pixelsPerHour]
  );

  const calculateResizeTopMinutes = useCallback(
    (deltaY: number, event: CalendarEvent | null): number => {
      if (!event) {
        const rawMinutes = (deltaY / pixelsPerHour) * 60;

        return Math.round(rawMinutes / MINUTES_PER_SNAP) * MINUTES_PER_SNAP;
      }
      const startDate = parseISO(event.startDate);
      const endDate = parseISO(event.endDate);

      return calculateSnappedResizeTopMinutes(
        deltaY,
        startDate,
        endDate,
        pixelsPerHour
      );
    },
    [pixelsPerHour]
  );

  const getDoctorIdFromPosition = useCallback(
    (clientX: number): string | null => {
      const viewport = viewportElement;
      if (!viewport) return null;
      const rect = viewport.getBoundingClientRect();
      const scrollLeft = viewport.scrollLeft;
      let relativeX: number;
      if (isRtlLayout) {
        relativeX = rect.right - clientX - TIME_COLUMN_WIDTH - scrollLeft;
      } else {
        relativeX = clientX - rect.left - TIME_COLUMN_WIDTH + scrollLeft;
      }
      if (relativeX < 0) return null;
      const doctorIndex = Math.floor(relativeX / columnWidth);
      if (doctorIndex >= 0 && doctorIndex < doctors.length) {
        return doctors[doctorIndex].id;
      }

      return null;
    },
    [columnWidth, doctors, isRtlLayout, viewportElement]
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
          hasDragConflictRef.current = false;
          dragOverDoctorIdRef.current = calendarEvent.dentistId ?? null;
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
        const originalStartDate = parseISO(calendarEvent.startDate);
        const originalEndDate = parseISO(calendarEvent.endDate);
        const duration = differenceInMinutes(
          originalEndDate,
          originalStartDate
        );
        const snapped = calculateSnappedMinutes(
          event.delta.y,
          originalStartDate
        );

        const activatorEvent = event.activatorEvent;
        let effectiveDentistId = calendarEvent.dentistId;
        if (activatorEvent) {
          let clientX: number | undefined;
          if ('clientX' in activatorEvent) {
            clientX = (activatorEvent as PointerEvent).clientX;
          } else if ('touches' in activatorEvent) {
            const touch = (activatorEvent as TouchEvent).touches[0];
            if (touch) {
              clientX = touch.clientX;
            }
          }
          if (clientX !== undefined) {
            const currentX = clientX + event.delta.x;
            lastPointerXRef.current = currentX;
            const hoveredDoctorId = getDoctorIdFromPosition(currentX);
            const canTransferBetweenDoctors = Boolean(onEventDoctorChange);
            const effectiveHoverDoctorId = canTransferBetweenDoctors
              ? hoveredDoctorId
              : (calendarEvent.dentistId ?? null);

            dragOverDoctorIdRef.current = effectiveHoverDoctorId;
            setTargetDoctorId(
              canTransferBetweenDoctors ? hoveredDoctorId : null
            );

            if (canTransferBetweenDoctors && hoveredDoctorId) {
              effectiveDentistId = hoveredDoctorId;
            }
          }
        }

        const proposedStart = addMinutes(originalStartDate, snapped);
        const proposedEnd = addMinutes(proposedStart, duration);

        const conflicts = getConflictingEvents(
          calendar.events,
          proposedStart,
          proposedEnd,
          effectiveDentistId,
          calendarEvent.patientId,
          calendarEvent.id
        );

        hasDragConflictRef.current = conflicts.length > 0;
        snappedDeltaMinutesRef.current = snapped;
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
    onDragEnd(event) {
      const calendarEvent = event.active.data.current?.event as
        | CalendarEvent
        | undefined;
      const type = event.active.data.current?.type as
        | 'move'
        | 'resize'
        | undefined;

      if (type === 'move' && calendarEvent) {
        const activatorEvent = event.activatorEvent;
        if (activatorEvent) {
          let clientX: number | undefined;
          if ('clientX' in activatorEvent) {
            clientX = (activatorEvent as PointerEvent).clientX;
          } else if ('touches' in activatorEvent) {
            const touch = (activatorEvent as TouchEvent).touches[0];
            if (touch) {
              clientX = touch.clientX;
            }
          }
          if (clientX !== undefined) {
            const currentX = clientX + event.delta.x;
            const finalDoctorId = getDoctorIdFromPosition(currentX);
            const canTransferBetweenDoctors = Boolean(onEventDoctorChange);
            setTargetDoctorId(canTransferBetweenDoctors ? finalDoctorId : null);
          }
        }
      }

      lastPointerXRef.current = null;
      isDraggingRef.current = false;
      setActiveEvent(null);
      setDragType(null);
      snappedDeltaMinutesRef.current = 0;
      hasDragConflictRef.current = false;
      dragOverDoctorIdRef.current = null;
      setResizingEventId(null);
      setResizeDeltaMinutes(0);
      setResizingTopEventId(null);
      setResizeTopDeltaMinutes(0);
    },
    onDragCancel() {
      lastPointerXRef.current = null;
      isDraggingRef.current = false;
      setActiveEvent(null);
      setDragType(null);
      snappedDeltaMinutesRef.current = 0;
      hasDragConflictRef.current = false;
      dragOverDoctorIdRef.current = null;
      setResizingEventId(null);
      setResizeDeltaMinutes(0);
      setResizingTopEventId(null);
      setResizeTopDeltaMinutes(0);
      setTargetDoctorId(null);
    }
  });

  useEffect(() => {
    if (dragType !== 'move' || !viewportElement) return;

    let rafId: number | null = null;
    const handleScroll = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        const pointerX = lastPointerXRef.current;
        if (pointerX === null) return;
        const hoveredDoctorId = getDoctorIdFromPosition(pointerX);
        const canTransfer = Boolean(onEventDoctorChange);
        const effective = canTransfer ? hoveredDoctorId : null;
        dragOverDoctorIdRef.current = effective;
        setTargetDoctorId(effective);
      });
    };

    viewportElement.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      viewportElement.removeEventListener('scroll', handleScroll);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [
    dragType,
    viewportElement,
    getDoctorIdFromPosition,
    onEventDoctorChange,
    setTargetDoctorId
  ]);

  const doctorViewEvents = useMemo(() => {
    if (!selectedDayWindow) {
      return EMPTY_EVENTS;
    }

    return calendar.events.filter((event) => {
      const eventStart = parseISO(event.startDate);
      const eventEnd = parseISO(event.endDate);

      return (
        eventStart < selectedDayWindow.end && eventEnd > selectedDayWindow.start
      );
    });
  }, [calendar.events, selectedDayWindow]);

  const { hours, earliestEventHour, latestEventHour } = useMemo(
    () =>
      getVisibleHours(
        calendar.visibleHours,
        doctorViewEvents,
        selectedTimeZone
      ),
    [calendar.visibleHours, doctorViewEvents, selectedTimeZone]
  );

  const totalRowsHeight = hours.length * pixelsPerHour;
  const totalColumnsWidth = doctors.length * columnWidth;
  const columnOffsetMultiplier = isRtlLayout ? -1 : 1;

  const rowViewportHeight = Math.max(
    0,
    scrollState.viewportHeight - DOCTOR_HEADER_HEIGHT
  );
  const visibleMinuteWindow = useMemo(
    () =>
      getVisibleMinuteWindow(
        scrollState.scrollTop,
        rowViewportHeight,
        earliestEventHour,
        DOCTOR_EVENT_WINDOW_OVERSCAN_MINUTES,
        pixelsPerHour
      ),
    [earliestEventHour, rowViewportHeight, scrollState.scrollTop, pixelsPerHour]
  );

  const sourceEventById = useMemo(
    () => new Map(doctorViewEvents.map((event) => [event.id, event] as const)),
    [doctorViewEvents]
  );

  const previewDoctorViewEvents = useMemo(() => {
    if (
      dragType === 'resize' &&
      resizingEventId !== null &&
      resizeDeltaMinutes !== 0
    ) {
      return doctorViewEvents.map((event) => {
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
      return doctorViewEvents.map((event) => {
        if (event.id !== resizingTopEventId) return event;
        const originalStart = parseISO(event.startDate);
        const nextStart = addMinutes(originalStart, resizeTopDeltaMinutes);

        return {
          ...event,
          startDate: nextStart.toISOString()
        };
      });
    }

    return doctorViewEvents;
  }, [
    doctorViewEvents,
    dragType,
    resizeDeltaMinutes,
    resizeTopDeltaMinutes,
    resizingEventId,
    resizingTopEventId
  ]);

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

  const eventsByDoctorId = useMemo(() => {
    const result = new Map<string, CalendarEvent[]>();
    for (const event of doctorViewEvents) {
      const dentistId = event.dentistId;
      if (!dentistId) continue;
      const existing = result.get(dentistId);
      if (existing) {
        existing.push(event);
      } else {
        result.set(dentistId, [event]);
      }
    }

    return result;
  }, [doctorViewEvents]);

  const doctorRenderSegments = useMemo(() => {
    if (!selectedDayWindow) {
      return EMPTY_SEGMENTS;
    }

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

  const initialVisitStartMinutes = useMemo(() => {
    if (doctorRenderSegments.length === 0) {
      return null;
    }

    let earliestSegment = doctorRenderSegments[0];
    let earliestSegmentTimestamp = Date.parse(earliestSegment.startDate);

    for (let index = 1; index < doctorRenderSegments.length; index += 1) {
      const segment = doctorRenderSegments[index];
      const segmentTimestamp = Date.parse(segment.startDate);

      if (segmentTimestamp < earliestSegmentTimestamp) {
        earliestSegment = segment;
        earliestSegmentTimestamp = segmentTimestamp;
      }
    }

    return earliestSegment.startMinutes;
  }, [doctorRenderSegments]);

  const segmentsByDoctorId = useMemo(() => {
    const result = new Map<string, CalendarEventRenderSegment[]>();
    for (const segment of doctorRenderSegments) {
      const dentistId = segment.doctorId;
      if (!dentistId) continue;

      const existing = result.get(dentistId);
      if (existing) {
        existing.push(segment);
      } else {
        result.set(dentistId, [segment]);
      }
    }

    return result;
  }, [doctorRenderSegments]);

  const visibleSegmentsByDoctorId = useMemo(() => {
    const result = new Map<string, CalendarEventRenderSegment[]>();
    for (const segment of doctorRenderSegments) {
      const dentistId = segment.doctorId;
      if (!dentistId) continue;

      const isVisible =
        forcedEventIds.has(segment.id) ||
        eventIntersectsMinuteWindow(
          segment.startMinutes,
          segment.endMinutes,
          visibleMinuteWindow.start,
          visibleMinuteWindow.end
        );

      if (!isVisible) continue;

      const existing = result.get(dentistId);
      if (existing) {
        existing.push(segment);
      } else {
        result.set(dentistId, [segment]);
      }
    }

    return result;
  }, [doctorRenderSegments, forcedEventIds, visibleMinuteWindow]);

  const previousVisibleSegmentsByDoctorIdRef = useRef<
    Map<string, CalendarEventRenderSegment[]>
  >(new Map());
  const stableVisibleSegmentsByDoctorId = useMemo(() => {
    const previous = previousVisibleSegmentsByDoctorIdRef.current;
    const result = new Map<string, CalendarEventRenderSegment[]>();
    let hasChanges = false;

    for (const [doctorId, segments] of visibleSegmentsByDoctorId) {
      const prevSegments = previous.get(doctorId);
      if (prevSegments && prevSegments.length === segments.length) {
        const sameSegments = segments.every((segment, index) => {
          const previousSegment = prevSegments[index];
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
          result.set(doctorId, prevSegments);
          continue;
        }
      }
      hasChanges = true;
      result.set(doctorId, segments);
    }

    for (const doctorId of previous.keys()) {
      if (!visibleSegmentsByDoctorId.has(doctorId)) {
        hasChanges = true;
      }
    }

    if (!hasChanges && result.size === previous.size) {
      return previous;
    }

    previousVisibleSegmentsByDoctorIdRef.current = result;

    return result;
  }, [visibleSegmentsByDoctorId]);

  const doctorsWithNoVisits = useMemo(() => {
    const result = new Set<string>();
    for (const doctor of doctors) {
      const events = eventsByDoctorId.get(doctor.id);
      if (!events || events.length === 0) {
        result.add(doctor.id);
      }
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
    columnWidth,
    stickyColumnWidth: TIME_COLUMN_WIDTH,
    isRtl: isRtlLayout
  });

  const handleTimeSlotClick = useCallback(
    (doctorId: string, hour: number, minute: number) => {
      const selectedInstant = createDateInTimeZone(
        {
          ...selectedDateParts,
          hour,
          minute
        },
        selectedTimeZone
      );

      onTimeSlotWithDoctorPress?.(
        selectedInstant,
        selectedInstant.getHours(),
        selectedInstant.getMinutes(),
        doctorId
      );
    },
    [onTimeSlotWithDoctorPress, selectedDateParts, selectedTimeZone]
  );

  const canCreateInDoctorColumn = useCallback(
    (doctorId: string) => {
      if (!onTimeSlotWithDoctorPress) {
        return false;
      }

      return canCreateInDoctorColumnRule?.(doctorId) ?? true;
    },
    [canCreateInDoctorColumnRule, onTimeSlotWithDoctorPress]
  );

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
      const isDragging = isDraggingRef.current;
      const now = Date.now();
      const timeSinceLastUpdate = now - lastScrollUpdate;
      const skipped =
        !isDragging &&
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
    const THROTTLE_MS = 150;
    let lastRun = 0;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    const runUpdate = () => {
      const container = containerRef.current;
      if (!container) return;
      const availableWidth = Math.max(
        container.offsetWidth - TIME_COLUMN_WIDTH,
        MIN_COLUMN_WIDTH
      );
      const visibleDoctorSlots = Math.max(
        1,
        Math.floor(availableWidth / MIN_COLUMN_WIDTH)
      );
      const visibleDoctorCount = Math.max(
        1,
        Math.min(visibleDoctorSlots, allDoctors.length)
      );
      const calculatedWidth = Math.max(
        MIN_COLUMN_WIDTH,
        Math.floor(availableWidth / visibleDoctorCount)
      );
      setColumnWidth(calculatedWidth);
    };

    const updateColumnWidth = () => {
      const now = Date.now();
      const elapsed = now - lastRun;
      if (elapsed >= THROTTLE_MS || lastRun === 0) {
        lastRun = now;
        runUpdate();
        if (timeoutId !== null) {
          clearTimeout(timeoutId);
          timeoutId = null;
        }
      } else if (timeoutId === null) {
        timeoutId = setTimeout(() => {
          timeoutId = null;
          lastRun = Date.now();
          runUpdate();
        }, THROTTLE_MS - elapsed);
      }
    };

    runUpdate();
    const observer = new ResizeObserver(updateColumnWidth);
    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => {
      observer.disconnect();
      if (timeoutId !== null) clearTimeout(timeoutId);
    };
  }, [allDoctors.length]);

  useEffect(() => {
    if (!selectedTimeZone) {
      return;
    }
    hasScrolledToNow.current = false;
  }, [selectedTimeZone]);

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
    const rowViewportHeight = Math.max(
      0,
      viewportElement.clientHeight - DOCTOR_HEADER_HEIGHT
    );
    const targetScrollTop =
      (minutesFromTop / 60) * pixelsPerHour - rowViewportHeight / 2;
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

  if (allDoctors.length === 0) {
    const emptyOverride = calendar.renderers?.doctorViewEmptyState;
    const emptyTitle = emptyOverride?.title ?? t('bigCalendar.noDoctors');
    const emptyDescription =
      emptyOverride !== undefined
        ? emptyOverride.description
        : t('bigCalendar.noDoctorsDescription');

    return (
      <div className="flex h-full items-center justify-center">
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <UsersIcon className="size-5" />
            </EmptyMedia>
            <EmptyTitle>{emptyTitle}</EmptyTitle>
            {emptyDescription && (
              <EmptyDescription>{emptyDescription}</EmptyDescription>
            )}
          </EmptyHeader>
        </Empty>
      </div>
    );
  }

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
            style={{ minWidth: `${TIME_COLUMN_WIDTH + totalColumnsWidth}px` }}
          >
            <div className="sticky top-0 z-20 flex border-b border-border/80 bg-background">
              <div
                className="sticky start-0 z-30 h-14 shrink-0 border-e bg-background"
                style={{ width: `${TIME_COLUMN_WIDTH}px` }}
              >
                <TimeZoneSelector
                  value={calendar.timeZone}
                  onChange={calendar.setTimeZone}
                />
              </div>
              <div
                className="relative shrink-0"
                style={{ width: `${totalColumnsWidth}px` }}
              >
                <DoctorHeaderRow
                  doctors={doctors}
                  eventsByDoctorId={eventsByDoctorId}
                  columnWidth={columnWidth}
                  totalWidth={totalColumnsWidth}
                  isRtl={isRtlLayout}
                />
              </div>
            </div>
            <div className="relative flex">
              <div
                className="sticky start-0 z-[12] shrink-0 border-e bg-background"
                style={{ width: `${TIME_COLUMN_WIDTH}px` }}
              >
                <div
                  className="relative transition-[height] duration-200 ease-out"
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
                      <div className="absolute -top-2.5 end-2 z-0 flex h-5 items-center">
                        {hourIndex !== 0 && (
                          <span className="text-xs text-text-secondary">
                            {format(new Date().setHours(hour, 0, 0, 0), 'h a', {
                              locale
                            })}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div
                className="relative shrink-0 transition-[height] duration-200 ease-out"
                style={{
                  width: `${totalColumnsWidth}px`,
                  height: `${totalRowsHeight}px`
                }}
              >
                <CalendarTimeline
                  firstVisibleHour={earliestEventHour}
                  lastVisibleHour={latestEventHour}
                  days={timelineDays}
                  timeZone={selectedTimeZone}
                  markerStickyOffsetPx={TIME_COLUMN_WIDTH}
                  lineStickyOffsetPx={TIME_COLUMN_WIDTH}
                />
                {doctors.map((doctor, doctorIndex) => {
                  const doctorId = doctor.id;
                  const allDoctorSegments =
                    segmentsByDoctorId.get(doctorId) ?? EMPTY_SEGMENTS;
                  const visibleDoctorSegments =
                    stableVisibleSegmentsByDoctorId.get(doctorId) ??
                    EMPTY_SEGMENTS;
                  const hasNoVisits = doctorsWithNoVisits.has(doctorId);
                  const canCreateColumn = canCreateInDoctorColumn(doctorId);
                  const columnOffset =
                    doctorIndex * columnWidth * columnOffsetMultiplier;
                  const isResizeTarget =
                    dragType === 'resize' &&
                    resizingEventId !== null &&
                    visibleDoctorSegments.some(
                      (segment) => segment.id === resizingEventId
                    );
                  const columnResizeDeltaMinutes = isResizeTarget
                    ? resizeDeltaMinutes
                    : 0;
                  const isResizeTopTarget =
                    dragType === 'resize-top' &&
                    resizingTopEventId !== null &&
                    visibleDoctorSegments.some(
                      (segment) => segment.id === resizingTopEventId
                    );
                  const columnResizeTopDeltaMinutes = isResizeTopTarget
                    ? resizeTopDeltaMinutes
                    : 0;

                  return (
                    <div
                      key={doctorId}
                      className="absolute top-0 h-full"
                      style={{
                        width: `${columnWidth}px`,
                        transform: `translateX(${columnOffset}px)`
                      }}
                    >
                      <DoctorColumn
                        doctor={doctor}
                        hours={hours}
                        totalHeight={totalRowsHeight}
                        allSegments={allDoctorSegments}
                        visibleSegments={visibleDoctorSegments}
                        hasNoVisits={hasNoVisits}
                        workingHours={calendar.workingHours}
                        selectedDayIndex={selectedDayIndex}
                        columnWidth={columnWidth}
                        pixelsPerHour={pixelsPerHour}
                        timeZone={selectedTimeZone}
                        onTimeSlotClick={handleTimeSlotClick}
                        canCreateInThisColumn={canCreateColumn}
                        activeEvent={activeEvent}
                        dragType={dragType}
                        resizingEventId={resizingEventId}
                        resizeDeltaMinutes={columnResizeDeltaMinutes}
                        resizingTopEventId={resizingTopEventId}
                        resizeTopDeltaMinutes={columnResizeTopDeltaMinutes}
                        disableDragDrop={calendar.disableDragDrop}
                      />
                    </div>
                  );
                })}
                <ActiveDropOverlayLayer
                  activeEvent={activeEvent}
                  dragType={dragType}
                  doctors={doctors}
                  columnWidth={columnWidth}
                  columnOffsetMultiplier={columnOffsetMultiplier}
                  dragOverDoctorIdRef={dragOverDoctorIdRef}
                  snappedDeltaMinutesRef={snappedDeltaMinutesRef}
                  hasDragConflictRef={hasDragConflictRef}
                  firstHour={hours[0] ?? 0}
                  totalHeight={totalRowsHeight}
                  selectedDayWindow={selectedDayWindow}
                  timeZone={selectedTimeZone}
                />
              </div>
            </div>
          </div>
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
