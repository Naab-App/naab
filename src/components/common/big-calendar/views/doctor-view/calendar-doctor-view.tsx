import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useDndMonitor } from '@dnd-kit/core';
import { UsersIcon } from '@phosphor-icons/react';
import {
  addMinutes,
  differenceInMinutes,
  format,
  isToday,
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

import { useCalendarContext } from '../../calendar-context';
import { CalendarTimeline } from '../../shared/calendar-timeline';
import { OverflowIndicators } from '../../shared/overflow-indicators';
import { DoctorColumn } from './doctor-column';
import { DoctorHeaderRow } from './doctor-header-row';

const TIME_COLUMN_WIDTH = 72;
const MIN_COLUMN_WIDTH = 240;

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

  const locale = i18n.language === 'ar' ? ar : enUS;
  const allDoctors = useMemo(() => calendar.doctors ?? [], [calendar.doctors]);
  const doctors = allDoctors;
  const selectedDate = calendar.selectedDate;
  const onTimeSlotWithDoctorPress = calendar.onTimeSlotWithDoctorPress;
  const isTodaySelected = isToday(selectedDate);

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
      const scrollArea = scrollAreaRef.current;
      if (!scrollArea) return null;
      const viewport = scrollArea.querySelector(
        '[data-slot="scroll-area-viewport"]'
      ) as HTMLElement | null;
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
    [columnWidth, doctors]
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
    onDragEnd() {
      setActiveEvent(null);
      setDragType(null);
      setSnappedDeltaMinutes(0);
      setResizingEventId(null);
      setResizeDeltaMinutes(0);
      setDragOverDoctorId(null);
    },
    onDragCancel() {
      setActiveEvent(null);
      setDragType(null);
      setSnappedDeltaMinutes(0);
      setResizingEventId(null);
      setResizeDeltaMinutes(0);
      setDragOverDoctorId(null);
      calendar.setTargetDoctorId(null);
    }
  });

  const { hours, earliestEventHour, latestEventHour } = getVisibleHours(
    calendar.visibleHours,
    calendar.filteredEvents
  );

  const eventsByDoctorId = useMemo(() => {
    const result = new Map<string, CalendarEvent[]>();
    for (const event of calendar.filteredEvents) {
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
  }, [calendar.filteredEvents]);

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
      onTimeSlotWithDoctorPress?.(selectedDate, hour, minute, doctorId);
    },
    [onTimeSlotWithDoctorPress, selectedDate]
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
    if (hasScrolledToNow.current || !isTodaySelected) return;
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
  }, [isTodaySelected]);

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
          <div className="flex flex-col">
            <div className="flex sticky top-0 z-20 border-b bg-background">
              <div
                className="shrink-0 h-14 border-e bg-background sticky start-0 z-30 flex items-center justify-center"
                style={{ width: `${TIME_COLUMN_WIDTH}px` }}
              >
                <span className="text-xs text-muted-foreground">
                  {format(selectedDate, 'EEE d', { locale })}
                </span>
              </div>
              <div className="flex relative shrink-0">
                <DoctorHeaderRow
                  doctors={doctors}
                  eventsByDoctorId={eventsByDoctorId}
                  columnWidth={columnWidth}
                />
              </div>
            </div>
            <div className="relative flex">
              <div
                className="shrink-0 sticky start-0 z-10 bg-background border-e"
                style={{ width: `${TIME_COLUMN_WIDTH}px` }}
              >
                {hours.map((hour, index) => (
                  <div
                    key={hour}
                    className="relative"
                    style={{ height: `${PIXELS_PER_HOUR}px` }}
                  >
                    <div className="absolute -top-2.5 end-2 flex h-5 items-center z-0">
                      {index !== 0 && (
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
              <div className="flex relative shrink-0">
                {doctors.map((doctor) => (
                  <DoctorColumn
                    key={doctor.id}
                    doctor={doctor}
                    hours={hours}
                    events={eventsByDoctorId.get(doctor.id) ?? []}
                    hasNoVisits={doctorsWithNoVisits.has(doctor.id)}
                    workingHours={calendar.workingHours}
                    selectedDate={selectedDate}
                    columnWidth={columnWidth}
                    onTimeSlotClick={handleTimeSlotClick}
                    canCreateInThisColumn={canCreateInDoctorColumn(doctor.id)}
                    activeEvent={activeEvent}
                    dragType={dragType}
                    snappedDeltaMinutes={snappedDeltaMinutes}
                    resizingEventId={resizingEventId}
                    resizeDeltaMinutes={resizeDeltaMinutes}
                    dragOverDoctorId={dragOverDoctorId}
                  />
                ))}
                <CalendarTimeline
                  firstVisibleHour={earliestEventHour}
                  lastVisibleHour={latestEventHour}
                  days={[selectedDate]}
                />
              </div>
            </div>
          </div>
          <ScrollBar orientation="horizontal" />
          <ScrollBar orientation="vertical" />
        </ScrollArea>
        <OverflowIndicators
          scrollAreaRef={scrollAreaRef}
          events={calendar.filteredEvents}
          earliestEventHour={earliestEventHour}
          headerOffset={56}
        />
      </div>
    </div>
  );
}
