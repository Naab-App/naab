import { useCallback, useEffect, useRef, useState } from 'react';
import type { CalendarEvent } from '@/@types/common/big-calendar';
import { useDndMonitor } from '@dnd-kit/core';
import { parseISO } from 'date-fns';
import {
  calculateSnappedMoveMinutes,
  calculateSnappedResizeMinutes,
  calculateSnappedResizeTopMinutes
} from '@/utils/common/big-calendar';

interface DoctorViewDndPropsHook {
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

type DoctorDragType = 'move' | 'resize' | 'resize-top';

const TIME_COLUMN_WIDTH = 72;

function getActivatorClientX(activatorEvent: Event): number | undefined {
  if ('clientX' in activatorEvent) {
    return (activatorEvent as PointerEvent).clientX;
  }

  return (activatorEvent as TouchEvent).touches[0]?.clientX;
}

function readDragPayload(active: {
  data: { current?: Record<string, unknown> };
}) {
  const data = active.data.current;

  return {
    calendarEvent: data?.event as CalendarEvent | undefined,
    type: data?.type as DoctorDragType | undefined
  };
}

export function useDoctorViewDnd(props: DoctorViewDndPropsHook) {
  const [activeEvent, setActiveEvent] = useState<CalendarEvent | null>(null);
  const [dragType, setDragType] = useState<DoctorDragType | null>(null);
  const [movePreview, setMovePreview] = useState<{
    dragOverDoctorId: string | null;
  }>({ dragOverDoctorId: null });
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
  const canTransfer = !!props.onEventDoctorChange;

  const getRelativeX = useCallback(
    (clientX: number): number | null => {
      const viewport = props.viewportElement;
      if (!viewport) return null;
      const rect = viewport.getBoundingClientRect();
      const scrollLeft = viewport.scrollLeft;
      const relativeX = props.isRtlLayout
        ? rect.right - clientX - TIME_COLUMN_WIDTH - scrollLeft
        : clientX - rect.left - TIME_COLUMN_WIDTH + scrollLeft;

      return relativeX < 0 ? null : relativeX;
    },
    [props.isRtlLayout, props.viewportElement]
  );

  const getDoctorIdAtPosition = useCallback(
    (clientX: number): string | null => {
      const relativeX = getRelativeX(clientX);
      if (relativeX === null) return null;
      const doctorIndex = Math.floor(relativeX / props.columnWidth);
      if (doctorIndex < 0 || doctorIndex >= props.doctors.length) {
        return null;
      }

      return props.doctors[doctorIndex].id;
    },
    [getRelativeX, props.columnWidth, props.doctors]
  );

  const calculateSnappedMinutes = useCallback(
    (deltaY: number, originalStartDate: Date) =>
      calculateSnappedMoveMinutes(
        deltaY,
        originalStartDate,
        props.pixelsPerHour
      ),
    [props.pixelsPerHour]
  );

  const calculateResizeMinutesFn = useCallback(
    (deltaY: number, event: CalendarEvent) =>
      calculateSnappedResizeMinutes(
        deltaY,
        parseISO(event.endDate),
        parseISO(event.startDate),
        props.pixelsPerHour
      ),
    [props.pixelsPerHour]
  );

  const calculateResizeTopMinutesFn = useCallback(
    (deltaY: number, event: CalendarEvent) =>
      calculateSnappedResizeTopMinutes(
        deltaY,
        parseISO(event.startDate),
        parseISO(event.endDate),
        props.pixelsPerHour
      ),
    [props.pixelsPerHour]
  );

  const clearDragState = () => {
    lastPointerXRef.current = null;
    setActiveEvent(null);
    setDragType(null);
    setMovePreview({ dragOverDoctorId: null });
    snappedDeltaMinutesRef.current = 0;
    dragOverDoctorIdRef.current = null;
    setResizingEventId(null);
    setResizeDeltaMinutes(0);
    setResizingTopEventId(null);
    setResizeTopDeltaMinutes(0);
  };

  const syncMoveDoctorHover = (
    clientX: number,
    calendarEvent: CalendarEvent
  ) => {
    lastPointerXRef.current = clientX;
    const hoveredDoctorId = getDoctorIdAtPosition(clientX);
    const dragOverDoctorId = canTransfer
      ? hoveredDoctorId
      : (calendarEvent.dentistId ?? null);

    dragOverDoctorIdRef.current = dragOverDoctorId;
    props.setTargetDoctorId(canTransfer ? hoveredDoctorId : null);
    setMovePreview((previous) =>
      previous.dragOverDoctorId === dragOverDoctorId
        ? previous
        : { dragOverDoctorId }
    );
  };

  useDndMonitor({
    onDragStart(event) {
      const { calendarEvent, type } = readDragPayload(event.active);
      if (!calendarEvent || !type) return;

      setDragType(type);

      if (type === 'move') {
        setActiveEvent(calendarEvent);
        const initialRect = event.active.rect.current.initial;
        const initialCenterX =
          initialRect != null ? initialRect.left + initialRect.width / 2 : null;
        const dragOverDoctorId =
          (initialCenterX !== null
            ? getDoctorIdAtPosition(initialCenterX)
            : null) ??
          calendarEvent.dentistId ??
          null;

        setMovePreview({ dragOverDoctorId });
        snappedDeltaMinutesRef.current = 0;
        dragOverDoctorIdRef.current = dragOverDoctorId;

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
        snappedDeltaMinutesRef.current = calculateSnappedMinutes(
          event.delta.y,
          parseISO(calendarEvent.startDate)
        );
        const activatorEvent = event.activatorEvent;
        if (activatorEvent) {
          const clientX = getActivatorClientX(activatorEvent);
          if (clientX !== undefined) {
            syncMoveDoctorHover(clientX + event.delta.x, calendarEvent);
          }
        }

        return;
      }

      if (type === 'resize') {
        setResizeDeltaMinutes(
          calculateResizeMinutesFn(event.delta.y, calendarEvent)
        );

        return;
      }

      if (type === 'resize-top') {
        setResizeTopDeltaMinutes(
          calculateResizeTopMinutesFn(event.delta.y, calendarEvent)
        );
      }
    },
    onDragEnd(event) {
      const { calendarEvent, type } = readDragPayload(event.active);

      if (type === 'move' && calendarEvent) {
        const pointerX = lastPointerXRef.current;
        if (pointerX !== null) {
          syncMoveDoctorHover(pointerX, calendarEvent);
        } else {
          const activatorEvent = event.activatorEvent;
          if (activatorEvent) {
            const clientX = getActivatorClientX(activatorEvent);
            if (clientX !== undefined) {
              syncMoveDoctorHover(clientX + event.delta.x, calendarEvent);
            }
          }
        }
      }

      clearDragState();
    },
    onDragCancel() {
      clearDragState();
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

        const dragOverDoctorId = canTransfer
          ? getDoctorIdAtPosition(pointerX)
          : null;
        dragOverDoctorIdRef.current = dragOverDoctorId;
        props.setTargetDoctorId(dragOverDoctorId);
        setMovePreview((previous) =>
          previous.dragOverDoctorId === dragOverDoctorId
            ? previous
            : { dragOverDoctorId }
        );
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
    canTransfer,
    dragType,
    getDoctorIdAtPosition,
    props.setTargetDoctorId,
    props.viewportElement
  ]);

  return {
    activeEvent,
    dragType,
    movePreview,
    resizingEventId,
    resizeDeltaMinutes,
    resizingTopEventId,
    resizeTopDeltaMinutes,
    snappedDeltaMinutesRef,
    hasDragConflictRef,
    dragOverDoctorIdRef
  };
}
