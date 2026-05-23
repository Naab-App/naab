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
const EMPTY_MOVE_PREVIEW = { dragOverDoctorId: null as string | null };

function getActivatorClientX(activatorEvent: Event): number | undefined {
  if ('clientX' in activatorEvent) {
    return (activatorEvent as PointerEvent).clientX;
  }

  return (activatorEvent as TouchEvent).touches[0]?.clientX;
}

function snapMinutesWithoutEvent(
  deltaY: number,
  pixelsPerHour: number
): number {
  const rawMinutes = (deltaY / pixelsPerHour) * 60;

  return Math.round(rawMinutes / MINUTES_PER_SNAP) * MINUTES_PER_SNAP;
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

function resolvePointerClientX(event: {
  activatorEvent: Event | null;
  delta: { x: number };
}): number | undefined {
  if (!event.activatorEvent) return undefined;
  const clientX = getActivatorClientX(event.activatorEvent);

  return clientX === undefined ? undefined : clientX + event.delta.x;
}

export function useDoctorViewDnd(props: DoctorViewDndPropsHook) {
  const [activeEvent, setActiveEvent] = useState<CalendarEvent | null>(null);
  const [dragType, setDragType] = useState<DoctorDragType | null>(null);
  const [movePreview, setMovePreview] = useState(EMPTY_MOVE_PREVIEW);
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

  const getDoctorIdAtClientX = useCallback(
    (clientX: number): string | null => {
      const viewport = props.viewportElement;
      if (!viewport) return null;

      const rect = viewport.getBoundingClientRect();
      const scrollLeft = viewport.scrollLeft;
      const relativeX = props.isRtlLayout
        ? rect.right - clientX - TIME_COLUMN_WIDTH - scrollLeft
        : clientX - rect.left - TIME_COLUMN_WIDTH + scrollLeft;

      if (relativeX < 0) return null;

      const doctorIndex = Math.floor(relativeX / props.columnWidth);
      if (doctorIndex < 0 || doctorIndex >= props.doctors.length) return null;

      return props.doctors[doctorIndex].id;
    },
    [props.columnWidth, props.doctors, props.isRtlLayout, props.viewportElement]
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
    (deltaY: number, event: CalendarEvent | null) => {
      if (!event) return snapMinutesWithoutEvent(deltaY, props.pixelsPerHour);

      return calculateSnappedResizeMinutes(
        deltaY,
        parseISO(event.endDate),
        parseISO(event.startDate),
        props.pixelsPerHour
      );
    },
    [props.pixelsPerHour]
  );

  const calculateResizeTopMinutesFn = useCallback(
    (deltaY: number, event: CalendarEvent | null) => {
      if (!event) return snapMinutesWithoutEvent(deltaY, props.pixelsPerHour);

      return calculateSnappedResizeTopMinutes(
        deltaY,
        parseISO(event.startDate),
        parseISO(event.endDate),
        props.pixelsPerHour
      );
    },
    [props.pixelsPerHour]
  );

  const clearDragState = () => {
    lastPointerXRef.current = null;
    setActiveEvent(null);
    setDragType(null);
    setMovePreview(EMPTY_MOVE_PREVIEW);
    snappedDeltaMinutesRef.current = 0;
    hasDragConflictRef.current = false;
    dragOverDoctorIdRef.current = null;
    setResizingEventId(null);
    setResizeDeltaMinutes(0);
    setResizingTopEventId(null);
    setResizeTopDeltaMinutes(0);
  };

  const setMovePreviewDoctorIfChanged = (dragOverDoctorId: string | null) => {
    setMovePreview((previous) =>
      previous.dragOverDoctorId === dragOverDoctorId
        ? previous
        : { dragOverDoctorId }
    );
  };

  const updateMovePointerHover = (
    clientX: number,
    calendarEvent: CalendarEvent
  ) => {
    lastPointerXRef.current = clientX;
    const hoveredDoctorId = getDoctorIdAtClientX(clientX);
    dragOverDoctorIdRef.current = canTransfer
      ? hoveredDoctorId
      : (calendarEvent.dentistId ?? null);
    props.setTargetDoctorId(canTransfer ? hoveredDoctorId : null);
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
            ? getDoctorIdAtClientX(initialCenterX)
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
        const snapped = calculateSnappedMinutes(
          event.delta.y,
          parseISO(calendarEvent.startDate)
        );
        const pointerClientX = resolvePointerClientX(event);
        if (pointerClientX !== undefined) {
          updateMovePointerHover(pointerClientX, calendarEvent);
        }
        snappedDeltaMinutesRef.current = snapped;
        setMovePreviewDoctorIfChanged(dragOverDoctorIdRef.current);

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
        const pointerClientX = resolvePointerClientX(event);
        if (pointerClientX !== undefined) {
          props.setTargetDoctorId(
            canTransfer ? getDoctorIdAtClientX(pointerClientX) : null
          );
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

        const doctorId = getDoctorIdAtClientX(pointerX);
        const effective = canTransfer ? doctorId : null;
        dragOverDoctorIdRef.current = effective;
        props.setTargetDoctorId(effective);
        setMovePreviewDoctorIfChanged(effective);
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
    getDoctorIdAtClientX,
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
