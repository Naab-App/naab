import { useCallback, useRef, useState } from 'react';
import type { CalendarEvent, WorkingHours } from '@/@types/common/big-calendar';
import { useDndMonitor } from '@dnd-kit/core';
import { addDays, addMinutes, differenceInMinutes, parseISO } from 'date-fns';
import {
  MINUTES_PER_SNAP,
  calculateSnappedMoveMinutes,
  calculateSnappedResizeMinutes,
  calculateSnappedResizeTopMinutes
} from '@/utils/common/big-calendar';
import { eventSpansMultipleDays } from '@/utils/common/big-calendar-segments';
import {
  getTimePartsInTimeZone,
  getWeekdayIndexInTimeZone
} from '@/utils/common/time-zone';

interface UseRangeViewDndOptions {
  pixelsPerHour: number;
  rangeDays: number;
  selectedTimeZone: string;
  workingHours: WorkingHours;
  gridRef: React.RefObject<HTMLDivElement | null>;
  direction: 'ltr' | 'rtl';
}

export function useRangeViewDnd(options: UseRangeViewDndOptions) {
  const {
    pixelsPerHour,
    rangeDays,
    selectedTimeZone,
    workingHours,
    gridRef,
    direction
  } = options;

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
      const workingHoursForDay = workingHours[targetDayOfWeek];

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
    [workingHours, selectedTimeZone, pixelsPerHour]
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
      const workingHoursForDay = workingHours[dayOfWeek];

      if (workingHoursForDay) {
        const endTimeParts = getTimePartsInTimeZone(endDate, selectedTimeZone);
        const eventEndMinutes = endTimeParts.hour * 60 + endTimeParts.minute;
        const workingEndMinutes = workingHoursForDay.to * 60;
        const maxResize = workingEndMinutes - eventEndMinutes;
        snapped = Math.min(maxResize, snapped);
      }

      return snapped;
    },
    [workingHours, selectedTimeZone, pixelsPerHour]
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
      const workingHoursForDay = workingHours[dayOfWeek];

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
    [workingHours, selectedTimeZone, pixelsPerHour]
  );

  const calculateDayOffset = useCallback(
    (deltaX: number): number => {
      if (columnWidthRef.current === 0) return 0;
      const effectiveDeltaX = direction === 'rtl' ? -deltaX : deltaX;
      const offset = Math.round(effectiveDeltaX / columnWidthRef.current);

      return Math.max(-(rangeDays - 1), Math.min(rangeDays - 1, offset));
    },
    [direction, rangeDays]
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
            columnWidthRef.current = gridRef.current.offsetWidth / rangeDays;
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
        hasDragConflictRef.current = false;
        snappedDeltaMinutesRef.current = snapped;
        dayOffsetRef.current = newDayOffset;
      } else if (type === 'resize' && calendarEvent) {
        const snapped = calculateResizeMinutes(event.delta.y, calendarEvent);
        setResizeDeltaMinutes(snapped);
      } else if (type === 'resize-top' && calendarEvent) {
        const snapped = calculateResizeTopMinutes(event.delta.y, calendarEvent);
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

  return {
    activeEvent,
    dragType,
    snappedDeltaMinutesRef,
    dayOffsetRef,
    hasDragConflictRef,
    isDraggingRef,
    resizingEventId,
    resizeDeltaMinutes,
    resizingTopEventId,
    resizeTopDeltaMinutes
  };
}
