import { useCallback, useEffect, useRef, useState } from 'react';
import type { CalendarEvent } from '@/@types/common/big-calendar';
import { useDndMonitor } from '@dnd-kit/core';
import { parseISO } from 'date-fns';
import {
  MINUTES_PER_SNAP,
  calculateSnappedMoveMinutes,
  calculateSnappedResizeMinutes,
  calculateSnappedResizeTopMinutes
} from '@/utils/common/big-calendar';

interface UseDoctorViewDndOptions {
  pixelsPerHour: number;
  isRtlLayout: boolean;
  viewportElement: HTMLElement | null;
  columnWidth: number;
  doctors: { id: string }[];
  onEventDoctorChange?: (
    event: CalendarEvent,
    newDoctorId: string,
    newStartDate: Date,
    newEndDate: Date
  ) => void;
  setTargetDoctorId: (doctorId: string | null) => void;
}

const TIME_COLUMN_WIDTH = 72;

export function useDoctorViewDnd(props: UseDoctorViewDndOptions) {
  const [activeEvent, setActiveEvent] = useState<CalendarEvent | null>(null);
  const [dragType, setDragType] = useState<
    'move' | 'resize' | 'resize-top' | null
  >(null);
  const [resizingEventId, setResizingEventId] = useState<
    CalendarEvent['id'] | null
  >(null);
  const [resizeDeltaMinutes, setResizeDeltaMinutes] = useState(0);
  const [resizingTopEventId, setResizingTopEventId] = useState<
    CalendarEvent['id'] | null
  >(null);
  const [resizeTopDeltaMinutes, setResizeTopDeltaMinutes] = useState(0);

  const snappedDeltaMinutesRef = useRef(0);
  const hasDragConflictRef = useRef(false);
  const dragOverDoctorIdRef = useRef<string | null>(null);
  const lastPointerXRef = useRef<number | null>(null);
  const isDraggingRef = useRef(false);

  const calculateSnappedMinutes = useCallback(
    (deltaY: number, originalStartDate: Date): number => {
      return calculateSnappedMoveMinutes(
        deltaY,
        originalStartDate,
        props.pixelsPerHour
      );
    },
    [props.pixelsPerHour]
  );

  const calculateResizeMinutesFn = useCallback(
    (deltaY: number, event: CalendarEvent | null): number => {
      if (!event) {
        const rawMinutes = (deltaY / props.pixelsPerHour) * 60;

        return Math.round(rawMinutes / MINUTES_PER_SNAP) * MINUTES_PER_SNAP;
      }
      const startDate = parseISO(event.startDate);
      const endDate = parseISO(event.endDate);

      return calculateSnappedResizeMinutes(
        deltaY,
        endDate,
        startDate,
        props.pixelsPerHour
      );
    },
    [props.pixelsPerHour]
  );

  const calculateResizeTopMinutesFn = useCallback(
    (deltaY: number, event: CalendarEvent | null): number => {
      if (!event) {
        const rawMinutes = (deltaY / props.pixelsPerHour) * 60;

        return Math.round(rawMinutes / MINUTES_PER_SNAP) * MINUTES_PER_SNAP;
      }
      const startDate = parseISO(event.startDate);
      const endDate = parseISO(event.endDate);

      return calculateSnappedResizeTopMinutes(
        deltaY,
        startDate,
        endDate,
        props.pixelsPerHour
      );
    },
    [props.pixelsPerHour]
  );

  const getDoctorIdFromPosition = useCallback(
    (clientX: number): string | null => {
      const viewport = props.viewportElement;
      if (!viewport) return null;
      const rect = viewport.getBoundingClientRect();
      const scrollLeft = viewport.scrollLeft;
      let relativeX: number;
      if (props.isRtlLayout) {
        relativeX = rect.right - clientX - TIME_COLUMN_WIDTH - scrollLeft;
      } else {
        relativeX = clientX - rect.left - TIME_COLUMN_WIDTH + scrollLeft;
      }
      if (relativeX < 0) return null;
      const doctorIndex = Math.floor(relativeX / props.columnWidth);
      if (doctorIndex >= 0 && doctorIndex < props.doctors.length) {
        return props.doctors[doctorIndex].id;
      }

      return null;
    },
    [props.columnWidth, props.doctors, props.isRtlLayout, props.viewportElement]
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
        const snapped = calculateSnappedMinutes(
          event.delta.y,
          originalStartDate
        );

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
            lastPointerXRef.current = currentX;
            const hoveredDoctorId = getDoctorIdFromPosition(currentX);
            const canTransferBetweenDoctors = Boolean(
              props.onEventDoctorChange
            );
            const effectiveHoverDoctorId = canTransferBetweenDoctors
              ? hoveredDoctorId
              : (calendarEvent.dentistId ?? null);

            dragOverDoctorIdRef.current = effectiveHoverDoctorId;
            props.setTargetDoctorId(
              canTransferBetweenDoctors ? hoveredDoctorId : null
            );
          }
        }
        hasDragConflictRef.current = false;
        snappedDeltaMinutesRef.current = snapped;
      } else if (type === 'resize' && calendarEvent) {
        const snapped = calculateResizeMinutesFn(event.delta.y, calendarEvent);
        setResizeDeltaMinutes(snapped);
      } else if (type === 'resize-top' && calendarEvent) {
        const snapped = calculateResizeTopMinutesFn(
          event.delta.y,
          calendarEvent
        );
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
            const canTransferBetweenDoctors = Boolean(
              props.onEventDoctorChange
            );
            props.setTargetDoctorId(
              canTransferBetweenDoctors ? finalDoctorId : null
            );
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
      props.setTargetDoctorId(null);
    }
  });

  useEffect(() => {
    if (dragType !== 'move' || !props.viewportElement) return;

    let rafId: number | null = null;
    const handleScroll = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        const pointerX = lastPointerXRef.current;
        if (pointerX === null) return;
        const hoveredDoctorId = getDoctorIdFromPosition(pointerX);
        const canTransfer = Boolean(props.onEventDoctorChange);
        const effective = canTransfer ? hoveredDoctorId : null;
        dragOverDoctorIdRef.current = effective;
        props.setTargetDoctorId(effective);
      });
    };

    props.viewportElement.addEventListener('scroll', handleScroll, {
      passive: true
    });

    return () => {
      props.viewportElement!.removeEventListener('scroll', handleScroll);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [
    dragType,
    props.viewportElement,
    getDoctorIdFromPosition,
    props.onEventDoctorChange,
    props.setTargetDoctorId
  ]);

  return {
    activeEvent,
    dragType,
    resizingEventId,
    resizeDeltaMinutes,
    resizingTopEventId,
    resizeTopDeltaMinutes,
    snappedDeltaMinutesRef,
    hasDragConflictRef,
    dragOverDoctorIdRef,
    isDraggingRef
  };
}
