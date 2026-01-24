import { useCallback, useState } from 'react';

import type { CalendarEvent } from '@/@types/common/big-calendar';
import type { DragEndEvent, DragMoveEvent, DragStartEvent } from '@dnd-kit/core';
import { addMinutes, differenceInMinutes, parseISO } from 'date-fns';

import { MINUTES_PER_SNAP, PIXELS_PER_HOUR } from '@/utils/common/big-calendar';

export interface DragState {
  activeEvent: CalendarEvent | null;
  snappedDeltaMinutes: number;
  rawDeltaY: number;
}

export interface UseBigCalendarDndOptions {
  onEventDrop?: (
    event: CalendarEvent,
    newStartDate: Date,
    newEndDate: Date
  ) => void;
}

export interface UseBigCalendarDndReturn {
  dragState: DragState;
  handleDragStart: (event: DragStartEvent) => void;
  handleDragMove: (event: DragMoveEvent) => void;
  handleDragEnd: (event: DragEndEvent) => void;
  handleDragCancel: () => void;
  getSnappedPosition: () => { top: number } | null;
}

export function useBigCalendarDnd(
  options: UseBigCalendarDndOptions
): UseBigCalendarDndReturn {
  const [dragState, setDragState] = useState<DragState>({
    activeEvent: null,
    snappedDeltaMinutes: 0,
    rawDeltaY: 0
  });

  const calculateSnappedMinutes = useCallback((deltaY: number): number => {
    const rawMinutes = (deltaY / PIXELS_PER_HOUR) * 60;
    return Math.round(rawMinutes / MINUTES_PER_SNAP) * MINUTES_PER_SNAP;
  }, []);

  const handleDragStart = useCallback((event: DragStartEvent) => {
    const calendarEvent = event.active.data.current?.event as
      | CalendarEvent
      | undefined;
    if (calendarEvent) {
      setDragState({
        activeEvent: calendarEvent,
        snappedDeltaMinutes: 0,
        rawDeltaY: 0
      });
    }
  }, []);

  const handleDragMove = useCallback(
    (event: DragMoveEvent) => {
      const deltaY = event.delta.y;
      const snappedMinutes = calculateSnappedMinutes(deltaY);

      setDragState((prev) => ({
        ...prev,
        snappedDeltaMinutes: snappedMinutes,
        rawDeltaY: deltaY
      }));
    },
    [calculateSnappedMinutes]
  );

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const calendarEvent = event.active.data.current?.event as
        | CalendarEvent
        | undefined;

      if (calendarEvent && dragState.snappedDeltaMinutes !== 0) {
        const originalStart = parseISO(calendarEvent.startDate);
        const originalEnd = parseISO(calendarEvent.endDate);
        const duration = differenceInMinutes(originalEnd, originalStart);

        const newStartDate = addMinutes(
          originalStart,
          dragState.snappedDeltaMinutes
        );
        const newEndDate = addMinutes(newStartDate, duration);

        options.onEventDrop?.(calendarEvent, newStartDate, newEndDate);
      }

      setDragState({
        activeEvent: null,
        snappedDeltaMinutes: 0,
        rawDeltaY: 0
      });
    },
    [dragState.snappedDeltaMinutes, options]
  );

  const handleDragCancel = useCallback(() => {
    setDragState({
      activeEvent: null,
      snappedDeltaMinutes: 0,
      rawDeltaY: 0
    });
  }, []);

  const getSnappedPosition = useCallback(() => {
    if (!dragState.activeEvent) return null;
    const snappedPixels =
      (dragState.snappedDeltaMinutes / 60) * PIXELS_PER_HOUR;
    return { top: snappedPixels };
  }, [dragState.activeEvent, dragState.snappedDeltaMinutes]);

  return {
    dragState,
    handleDragStart,
    handleDragMove,
    handleDragEnd,
    handleDragCancel,
    getSnappedPosition
  };
}

