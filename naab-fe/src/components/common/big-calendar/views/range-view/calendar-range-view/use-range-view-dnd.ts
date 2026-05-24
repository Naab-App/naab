import { useCallback, useRef, useState } from 'react';
import type { CalendarEvent, WorkingHours } from '@/@types/common/big-calendar';
import type { RangeViewDndPropsHook } from '@/@types/common/components/big-calendar/views/range-view/calendar-range-view/use-range-view-dnd';
import { useDndMonitor } from '@dnd-kit/core';
import { addDays, addMinutes, differenceInMinutes, parseISO } from 'date-fns';
import {
  calculateSnappedMoveMinutes,
  calculateSnappedResizeMinutes,
  calculateSnappedResizeTopMinutes
} from '@/utils/common/big-calendar';
import { eventSpansMultipleDays } from '@/utils/common/big-calendar-segments';
import {
  getTimePartsInTimeZone,
  getWeekdayIndexInTimeZone
} from '@/utils/common/time-zone';

type RangeDragType = 'move' | 'resize' | 'resize-top';

function readDragPayload(active: {
  data: { current?: Record<string, unknown> };
}) {
  const data = active.data.current;

  return {
    calendarEvent: data?.event as CalendarEvent | undefined,
    type: data?.type as RangeDragType | undefined
  };
}

function minutesInTimeZone(date: Date, timeZone: string): number {
  const { hour, minute } = getTimePartsInTimeZone(date, timeZone);

  return hour * 60 + minute;
}

function spansMultipleDaysInZone(
  timeZone: string,
  ...ranges: readonly [Date, Date][]
): boolean {
  return ranges.some(([start, end]) =>
    eventSpansMultipleDays(start, end, timeZone)
  );
}

function clampMoveSnap(
  snapped: number,
  startDate: Date,
  endDate: Date,
  targetDayOffset: number,
  workingHours: WorkingHours,
  timeZone: string
): number {
  const duration = differenceInMinutes(endDate, startDate);
  const proposedStart = addMinutes(addDays(startDate, targetDayOffset), snapped);
  const proposedEnd = addMinutes(proposedStart, duration);
  if (
    spansMultipleDaysInZone(
      timeZone,
      [startDate, endDate],
      [proposedStart, proposedEnd]
    )
  ) {
    return snapped;
  }
  const dayHours =
    workingHours[
      (getWeekdayIndexInTimeZone(startDate, timeZone) + targetDayOffset + 7) % 7
    ];
  if (!dayHours) return snapped;
  const eventStartMinutes = minutesInTimeZone(startDate, timeZone);
  const minOffset = dayHours.from * 60 - eventStartMinutes;
  const maxOffset = dayHours.to * 60 - (eventStartMinutes + duration);

  return Math.max(minOffset, Math.min(maxOffset, snapped));
}

function clampResizeSnap(
  edge: 'bottom' | 'top',
  snapped: number,
  startDate: Date,
  endDate: Date,
  workingHours: WorkingHours,
  timeZone: string
): number {
  const proposed =
    edge === 'bottom' ? addMinutes(endDate, snapped) : addMinutes(startDate, snapped);
  const proposedRange: [Date, Date] =
    edge === 'bottom' ? [startDate, proposed] : [proposed, endDate];
  if (spansMultipleDaysInZone(timeZone, [startDate, endDate], proposedRange)) {
    return snapped;
  }
  const dayHours = workingHours[getWeekdayIndexInTimeZone(startDate, timeZone)];
  if (!dayHours) return snapped;
  if (edge === 'bottom') {
    return Math.min(
      dayHours.to * 60 - minutesInTimeZone(endDate, timeZone),
      snapped
    );
  }

  return Math.max(
    dayHours.from * 60 - minutesInTimeZone(startDate, timeZone),
    snapped
  );
}

export function useRangeViewDnd(props: RangeViewDndPropsHook) {
  const [activeEvent, setActiveEvent] = useState<CalendarEvent | null>(null);
  const [dragType, setDragType] = useState<RangeDragType | null>(null);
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
    (deltaY: number, event: CalendarEvent, targetDayOffset: number) => {
      const startDate = parseISO(event.startDate);
      const endDate = parseISO(event.endDate);

      return clampMoveSnap(
        calculateSnappedMoveMinutes(deltaY, startDate, props.pixelsPerHour),
        startDate,
        endDate,
        targetDayOffset,
        props.workingHours,
        props.selectedTimeZone
      );
    },
    [props.pixelsPerHour, props.selectedTimeZone, props.workingHours]
  );

  const calculateResizeMinutes = useCallback(
    (deltaY: number, event: CalendarEvent) => {
      const startDate = parseISO(event.startDate);
      const endDate = parseISO(event.endDate);

      return clampResizeSnap(
        'bottom',
        calculateSnappedResizeMinutes(
          deltaY,
          endDate,
          startDate,
          props.pixelsPerHour
        ),
        startDate,
        endDate,
        props.workingHours,
        props.selectedTimeZone
      );
    },
    [props.pixelsPerHour, props.selectedTimeZone, props.workingHours]
  );

  const calculateResizeTopMinutes = useCallback(
    (deltaY: number, event: CalendarEvent) => {
      const startDate = parseISO(event.startDate);
      const endDate = parseISO(event.endDate);

      return clampResizeSnap(
        'top',
        calculateSnappedResizeTopMinutes(
          deltaY,
          startDate,
          endDate,
          props.pixelsPerHour
        ),
        startDate,
        endDate,
        props.workingHours,
        props.selectedTimeZone
      );
    },
    [props.pixelsPerHour, props.selectedTimeZone, props.workingHours]
  );

  const calculateDayOffset = useCallback(
    (deltaX: number) => {
      if (columnWidthRef.current === 0) return 0;
      const effectiveDeltaX =
        props.direction === 'rtl' ? -deltaX : deltaX;
      const offset = Math.round(effectiveDeltaX / columnWidthRef.current);

      return Math.max(
        -(props.rangeDays - 1),
        Math.min(props.rangeDays - 1, offset)
      );
    },
    [props.direction, props.rangeDays]
  );

  const clearDragState = () => {
    isDraggingRef.current = false;
    setActiveEvent(null);
    setDragType(null);
    snappedDeltaMinutesRef.current = 0;
    dayOffsetRef.current = 0;
    setResizingEventId(null);
    setResizeDeltaMinutes(0);
    setResizingTopEventId(null);
    setResizeTopDeltaMinutes(0);
  };

  useDndMonitor({
    onDragStart(event) {
      const { calendarEvent, type } = readDragPayload(event.active);
      if (!calendarEvent || !type) return;
      isDraggingRef.current = true;
      setDragType(type);
      if (type === 'move') {
        setActiveEvent(calendarEvent);
        snappedDeltaMinutesRef.current = 0;
        dayOffsetRef.current = 0;
        if (props.gridRef.current) {
          columnWidthRef.current =
            props.gridRef.current.offsetWidth / props.rangeDays;
        }

        return;
      }
      if (type === 'resize') {
        setResizingEventId(calendarEvent.id);
        setResizeDeltaMinutes(0);

        return;
      }
      setResizingTopEventId(calendarEvent.id);
      setResizeTopDeltaMinutes(0);
    },
    onDragMove(event) {
      const { calendarEvent, type } = readDragPayload(event.active);
      if (!calendarEvent || !type) return;
      if (type === 'move') {
        dayOffsetRef.current = calculateDayOffset(event.delta.x);
        snappedDeltaMinutesRef.current = calculateSnappedMinutes(
          event.delta.y,
          calendarEvent,
          dayOffsetRef.current
        );

        return;
      }
      if (type === 'resize') {
        setResizeDeltaMinutes(
          calculateResizeMinutes(event.delta.y, calendarEvent)
        );

        return;
      }
      setResizeTopDeltaMinutes(
        calculateResizeTopMinutes(event.delta.y, calendarEvent)
      );
    },
    onDragEnd: clearDragState,
    onDragCancel: clearDragState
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
