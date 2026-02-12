import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useDndMonitor } from '@dnd-kit/core';
import { UsersIcon } from '@phosphor-icons/react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { addMinutes, differenceInMinutes, format, parseISO } from 'date-fns';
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
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { useBreakpoint } from '@/hooks/common';
import { cn } from '@/utils/common';
import {
  calculateSnappedMoveMinutes,
  calculateSnappedResizeMinutes,
  findNearestAvailableSlot,
  getConflictingEvents,
  getMaxResizeEndTime,
  getVisibleHours,
  MINUTES_PER_SNAP,
  PIXELS_PER_HOUR
} from '@/utils/common/big-calendar';
import {
  buildEventTimeMeta,
  createPinnedRangeExtractor,
  DRAG_COLUMN_OVERSCAN,
  DRAG_ROW_OVERSCAN,
  EVENT_WINDOW_OVERSCAN_MINUTES,
  eventIntersectsMinuteWindow,
  getVisibleMinuteWindow,
  IDLE_COLUMN_OVERSCAN,
  IDLE_ROW_OVERSCAN
} from '@/utils/common/big-calendar-virtualization';
import {
  createDateInTimeZone,
  getDateKeyInTimeZone,
  getTimePartsInTimeZone,
  getWeekdayIndexInTimeZone
} from '@/utils/common/time-zone';

import { useCalendarContext } from '../../calendar-context';
import { CalendarTimeline } from '../../shared/calendar-timeline';
import { OverflowIndicators } from '../../shared/overflow-indicators';
import { DoctorColumn } from './doctor-column';
import { DoctorHeaderRow } from './doctor-header-row';

const TIME_COLUMN_WIDTH = 72;
const MIN_COLUMN_WIDTH = 240;
const DOCTOR_HEADER_HEIGHT = 56;
const VIEWPORT_SELECTOR = '[data-slot="scroll-area-viewport"]';

export function CalendarDoctorView() {
  const { t, i18n } = useTranslation();
  useBreakpoint();
  const calendar = useCalendarContext();
  const containerRef = useRef<HTMLDivElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const hasScrolledToNow = useRef(false);
  const [columnWidth, setColumnWidth] = useState(MIN_COLUMN_WIDTH);
  const [activeEvent, setActiveEvent] = useState<CalendarEvent | null>(null);
  const [dragType, setDragType] = useState<'move' | 'resize' | null>(null);
  const [snappedDeltaMinutes, setSnappedDeltaMinutes] = useState(0);
  const [resizingEventId, setResizingEventId] = useState<
    CalendarEvent['id'] | null
  >(null);
  const [resizeDeltaMinutes, setResizeDeltaMinutes] = useState(0);
  const [dragOverDoctorId, setDragOverDoctorId] = useState<string | null>(null);
  const [viewportElement, setViewportElement] = useState<HTMLElement | null>(
    null
  );
  const [scrollState, setScrollState] = useState({
    scrollTop: 0,
    viewportHeight: 0
  });
  const lastPointerXRef = useRef<number | null>(null);

  const locale = i18n.language === 'ar' ? ar : enUS;
  const selectedTimeZone = calendar.timeZone;
  const allDoctors = useMemo(() => calendar.doctors ?? [], [calendar.doctors]);
  const doctors = allDoctors;
  const doctorIndexById = useMemo(
    () => new Map(doctors.map((doctor, index) => [doctor.id, index] as const)),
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
  const selectedDateKey = useMemo(
    () =>
      `${selectedDateParts.year}-${String(selectedDateParts.month).padStart(2, '0')}-${String(selectedDateParts.day).padStart(2, '0')}`,
    [selectedDateParts]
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
  const selectedDayIndex = useMemo(
    () => getWeekdayIndexInTimeZone(selectedDateInTimeZone, selectedTimeZone),
    [selectedDateInTimeZone, selectedTimeZone]
  );
  const onTimeSlotWithDoctorPress = calendar.onTimeSlotWithDoctorPress;
  const isTodaySelected = useMemo(
    () =>
      selectedDateKey === getDateKeyInTimeZone(new Date(), selectedTimeZone),
    [selectedDateKey, selectedTimeZone]
  );

  const calculateSnappedMinutes = useCallback(
    (deltaY: number, originalStartDate: Date): number => {
      return calculateSnappedMoveMinutes(deltaY, originalStartDate);
    },
    []
  );

  const calculateResizeMinutes = useCallback(
    (deltaY: number, event: CalendarEvent | null): number => {
      if (!event) {
        const rawMinutes = (deltaY / PIXELS_PER_HOUR) * 60;
        return Math.round(rawMinutes / MINUTES_PER_SNAP) * MINUTES_PER_SNAP;
      }
      const startDate = parseISO(event.startDate);
      const endDate = parseISO(event.endDate);
      return calculateSnappedResizeMinutes(deltaY, endDate, startDate);
    },
    []
  );

  const getDoctorIdFromPosition = useCallback(
    (clientX: number): string | null => {
      const viewport = viewportElement;
      if (!viewport) return null;
      const isRtl =
        document.dir === 'rtl' || document.documentElement.dir === 'rtl';
      const rect = viewport.getBoundingClientRect();
      const scrollLeft = viewport.scrollLeft;
      let relativeX: number;
      if (isRtl) {
        const scrollRight =
          viewport.scrollWidth - viewport.clientWidth + scrollLeft;
        relativeX = rect.right - clientX - TIME_COLUMN_WIDTH + scrollRight;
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
    [columnWidth, doctors, viewportElement]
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
          setDragOverDoctorId(calendarEvent.dentistId ?? null);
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
        const originalStartDate = parseISO(calendarEvent.startDate);
        const originalEndDate = parseISO(calendarEvent.endDate);
        const duration = differenceInMinutes(
          originalEndDate,
          originalStartDate
        );
        let snapped = calculateSnappedMinutes(event.delta.y, originalStartDate);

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
            const canTransferBetweenDoctors = Boolean(
              calendar.onEventDoctorChange
            );
            const effectiveHoverDoctorId = canTransferBetweenDoctors
              ? hoveredDoctorId
              : (calendarEvent.dentistId ?? null);

            setDragOverDoctorId(effectiveHoverDoctorId);
            calendar.setTargetDoctorId(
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

        if (conflicts.length > 0) {
          const adjustedStart = findNearestAvailableSlot(
            calendar.events,
            proposedStart,
            duration,
            effectiveDentistId,
            calendarEvent.patientId,
            calendarEvent.id,
            'both'
          );

          if (adjustedStart) {
            snapped = differenceInMinutes(adjustedStart, originalStartDate);
          }
        }

        setSnappedDeltaMinutes(snapped);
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
            const canTransferBetweenDoctors = Boolean(
              calendar.onEventDoctorChange
            );
            calendar.setTargetDoctorId(
              canTransferBetweenDoctors ? finalDoctorId : null
            );
          }
        }
      }

      lastPointerXRef.current = null;
      setActiveEvent(null);
      setDragType(null);
      setSnappedDeltaMinutes(0);
      setResizingEventId(null);
      setResizeDeltaMinutes(0);
      setDragOverDoctorId(null);
    },
    onDragCancel() {
      lastPointerXRef.current = null;
      setActiveEvent(null);
      setDragType(null);
      setSnappedDeltaMinutes(0);
      setResizingEventId(null);
      setResizeDeltaMinutes(0);
      setDragOverDoctorId(null);
      calendar.setTargetDoctorId(null);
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
        const canTransfer = Boolean(calendar.onEventDoctorChange);
        const effective = canTransfer ? hoveredDoctorId : null;
        setDragOverDoctorId(effective);
        calendar.setTargetDoctorId(effective);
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
    calendar.onEventDoctorChange,
    calendar.setTargetDoctorId
  ]);

  const doctorViewEvents = useMemo(() => {
    return calendar.events.filter((event) => {
      const eventStart = parseISO(event.startDate);
      const eventDayKey = getDateKeyInTimeZone(eventStart, selectedTimeZone);
      return eventDayKey === selectedDateKey;
    });
  }, [calendar.events, selectedDateKey, selectedTimeZone]);

  const { hours, earliestEventHour, latestEventHour } = getVisibleHours(
    calendar.visibleHours,
    doctorViewEvents,
    selectedTimeZone
  );

  const resizingEvent = useMemo(() => {
    if (resizingEventId === null) {
      return null;
    }
    return (
      doctorViewEvents.find((event) => event.id === resizingEventId) ?? null
    );
  }, [doctorViewEvents, resizingEventId]);

  const pinnedRowIndexes = useMemo(() => {
    const result: number[] = [];
    if (hours.length === 0) {
      return result;
    }

    const pushEvent = (event: CalendarEvent | null) => {
      if (!event) return;
      const eventMeta = buildEventTimeMeta(event, selectedTimeZone);
      const eventHour = Math.floor(eventMeta.startMinutes / 60);
      const rowIndex = eventHour - earliestEventHour;
      if (rowIndex >= 0 && rowIndex < hours.length) {
        result.push(rowIndex);
      }
    };

    pushEvent(activeEvent);
    pushEvent(resizingEvent);

    return result;
  }, [
    activeEvent,
    earliestEventHour,
    hours.length,
    resizingEvent,
    selectedTimeZone
  ]);

  const pinnedDoctorIndexes = useMemo(() => {
    const result: number[] = [];
    if (activeEvent?.dentistId) {
      const activeIndex = doctorIndexById.get(activeEvent.dentistId);
      if (activeIndex !== undefined) {
        result.push(activeIndex);
      }
    }
    if (dragOverDoctorId) {
      const hoveredIndex = doctorIndexById.get(dragOverDoctorId);
      if (hoveredIndex !== undefined) {
        result.push(hoveredIndex);
      }
    }
    return result;
  }, [activeEvent, dragOverDoctorId, doctorIndexById]);

  const rowVirtualizer = useVirtualizer({
    count: hours.length,
    getScrollElement: () => viewportElement,
    estimateSize: () => PIXELS_PER_HOUR,
    overscan: dragType ? DRAG_ROW_OVERSCAN : IDLE_ROW_OVERSCAN,
    rangeExtractor: createPinnedRangeExtractor(pinnedRowIndexes)
  });
  const virtualRows = rowVirtualizer.getVirtualItems();
  const totalRowsHeight = rowVirtualizer.getTotalSize();

  const columnVirtualizer = useVirtualizer({
    horizontal: true,
    count: doctors.length,
    getScrollElement: () => viewportElement,
    estimateSize: () => columnWidth,
    overscan: dragType ? DRAG_COLUMN_OVERSCAN : IDLE_COLUMN_OVERSCAN,
    rangeExtractor: createPinnedRangeExtractor(pinnedDoctorIndexes)
  });
  const virtualColumns = columnVirtualizer.getVirtualItems();
  const totalColumnsWidth = columnVirtualizer.getTotalSize();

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
        EVENT_WINDOW_OVERSCAN_MINUTES
      ),
    [earliestEventHour, rowViewportHeight, scrollState.scrollTop]
  );

  const eventMetaById = useMemo(() => {
    const result = new Map<
      CalendarEvent['id'],
      ReturnType<typeof buildEventTimeMeta>
    >();
    for (const event of doctorViewEvents) {
      result.set(event.id, buildEventTimeMeta(event, selectedTimeZone));
    }
    return result;
  }, [doctorViewEvents, selectedTimeZone]);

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

  const visibleEventsByDoctorId = useMemo(() => {
    const result = new Map<string, CalendarEvent[]>();
    for (const event of doctorViewEvents) {
      const dentistId = event.dentistId;
      if (!dentistId) continue;

      const isForced = forcedEventIds.has(event.id);
      const eventMeta = eventMetaById.get(event.id);
      const isVisible =
        isForced && eventMeta !== undefined
          ? true
          : eventMeta !== undefined &&
            eventIntersectsMinuteWindow(
              eventMeta.startMinutes,
              eventMeta.endMinutes,
              visibleMinuteWindow.start,
              visibleMinuteWindow.end
            );

      if (!isVisible) continue;

      const existing = result.get(dentistId);
      if (existing) {
        existing.push(event);
      } else {
        result.set(dentistId, [event]);
      }
    }
    return result;
  }, [doctorViewEvents, eventMetaById, forcedEventIds, visibleMinuteWindow]);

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
      return calendar.canCreateInDoctorColumn?.(doctorId) ?? true;
    },
    [calendar, onTimeSlotWithDoctorPress]
  );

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
    const updateColumnWidth = () => {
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

    updateColumnWidth();
    const observer = new ResizeObserver(updateColumnWidth);
    if (containerRef.current) {
      observer.observe(containerRef.current);
    }
    return () => observer.disconnect();
  }, [allDoctors.length]);

  useEffect(() => {
    if (doctors.length === 0) {
      columnVirtualizer.measure();
      return;
    }
    if (columnWidth <= 0) {
      return;
    }
    columnVirtualizer.measure();
  }, [columnVirtualizer, columnWidth, doctors.length]);

  useEffect(() => {
    if (!selectedDateKey || !selectedTimeZone) {
      return;
    }
    hasScrolledToNow.current = false;
  }, [selectedDateKey, selectedTimeZone]);

  useEffect(() => {
    if (hasScrolledToNow.current || !isTodaySelected || !viewportElement)
      return;

    const currentHour = getTimePartsInTimeZone(
      new Date(),
      selectedTimeZone
    ).hour;
    const targetHour = Math.max(0, currentHour - 1);
    const scrollTop = targetHour * PIXELS_PER_HOUR;

    viewportElement.scrollTop = scrollTop;
    hasScrolledToNow.current = true;
  }, [isTodaySelected, selectedTimeZone, viewportElement]);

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
        'flex h-full min-h-0 flex-col overflow-hidden',
        calendar.classNames?.doctorView
      )}
    >
      <div className="relative flex-1 min-h-0 overflow-hidden">
        <ScrollArea className="h-full" ref={scrollAreaRef} type="always">
          <div
            className="flex flex-col"
            style={{ minWidth: `${TIME_COLUMN_WIDTH + totalColumnsWidth}px` }}
          >
            <div className="sticky top-0 z-20 flex border-b bg-background">
              <div
                className="sticky start-0 z-30 flex h-14 shrink-0 items-center justify-center border-e bg-background"
                style={{ width: `${TIME_COLUMN_WIDTH}px` }}
              >
                <span className="text-xs text-text-secondary">
                  {format(selectedDate, 'EEE d', { locale })}
                </span>
              </div>
              <div
                className="relative shrink-0"
                style={{ width: `${totalColumnsWidth}px` }}
              >
                <DoctorHeaderRow
                  doctors={doctors}
                  eventsByDoctorId={eventsByDoctorId}
                  virtualColumns={virtualColumns}
                  totalWidth={totalColumnsWidth}
                />
              </div>
            </div>
            <div className="relative flex">
              <div
                className="sticky start-0 z-10 shrink-0 border-e bg-background"
                style={{ width: `${TIME_COLUMN_WIDTH}px` }}
              >
                <div
                  className="relative"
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
                        <div className="absolute -top-2.5 end-2 z-0 flex h-5 items-center">
                          {row.index !== 0 && (
                            <span className="text-xs text-text-secondary">
                              {format(
                                new Date().setHours(hour, 0, 0, 0),
                                'h a',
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
              </div>
              <div
                className="relative shrink-0"
                style={{
                  width: `${totalColumnsWidth}px`,
                  height: `${totalRowsHeight}px`
                }}
              >
                {virtualColumns.map((column) => {
                  const doctor = doctors[column.index];
                  if (!doctor) {
                    return null;
                  }

                  return (
                    <div
                      key={doctor.id}
                      className="absolute top-0 h-full"
                      style={{
                        width: `${column.size}px`,
                        transform: `translateX(${column.start}px)`
                      }}
                    >
                      <DoctorColumn
                        doctor={doctor}
                        hours={hours}
                        virtualRows={virtualRows}
                        totalHeight={totalRowsHeight}
                        events={visibleEventsByDoctorId.get(doctor.id) ?? []}
                        hasNoVisits={doctorsWithNoVisits.has(doctor.id)}
                        workingHours={calendar.workingHours}
                        selectedDayIndex={selectedDayIndex}
                        columnWidth={column.size}
                        timeZone={selectedTimeZone}
                        onTimeSlotClick={handleTimeSlotClick}
                        canCreateInThisColumn={canCreateInDoctorColumn(
                          doctor.id
                        )}
                        activeEvent={activeEvent}
                        dragType={dragType}
                        snappedDeltaMinutes={snappedDeltaMinutes}
                        resizingEventId={resizingEventId}
                        resizeDeltaMinutes={resizeDeltaMinutes}
                        dragOverDoctorId={dragOverDoctorId}
                      />
                    </div>
                  );
                })}
                <CalendarTimeline
                  firstVisibleHour={earliestEventHour}
                  lastVisibleHour={latestEventHour}
                  days={[selectedDateInTimeZone]}
                  timeZone={selectedTimeZone}
                />
              </div>
            </div>
          </div>
          <ScrollBar orientation="horizontal" />
          <ScrollBar orientation="vertical" />
        </ScrollArea>
        <OverflowIndicators
          scrollAreaRef={scrollAreaRef}
          events={doctorViewEvents}
          earliestEventHour={earliestEventHour}
          headerOffset={DOCTOR_HEADER_HEIGHT}
          timeZone={selectedTimeZone}
        />
      </div>
    </div>
  );
}
