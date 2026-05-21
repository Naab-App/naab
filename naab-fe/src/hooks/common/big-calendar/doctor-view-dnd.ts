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

interface DoctorColumnHit {
  doctorId: string | null;
  pointerRatioWithinColumn: number | null;
}

const TIME_COLUMN_WIDTH = 72;
const EMPTY_COLUMN_HIT: DoctorColumnHit = {
  doctorId: null,
  pointerRatioWithinColumn: null
};
const EMPTY_MOVE_PREVIEW = {
  snappedDeltaMinutes: 0,
  dragOverDoctorId: null as string | null,
  pointerRatioWithinColumn: null as number | null
};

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
  const isDraggingRef = useRef(false);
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

  const getDoctorLocationFromPosition = useCallback(
    (clientX: number): DoctorColumnHit => {
      const relativeX = getRelativeX(clientX);
      if (relativeX === null) return EMPTY_COLUMN_HIT;
      const doctorIndex = Math.floor(relativeX / props.columnWidth);
      if (doctorIndex < 0 || doctorIndex >= props.doctors.length) {
        return EMPTY_COLUMN_HIT;
      }
      const columnStart = doctorIndex * props.columnWidth;

      return {
        doctorId: props.doctors[doctorIndex].id,
        pointerRatioWithinColumn: Math.max(
          0,
          Math.min(0.999999, (relativeX - columnStart) / props.columnWidth)
        )
      };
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
    isDraggingRef.current = false;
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

  const setMovePreviewIfChanged = (
    snapped: number,
    dragOverDoctorId: string | null,
    pointerX: number | null
  ) => {
    const location = getDoctorLocationFromPosition(pointerX ?? 0);
    setMovePreview((previous) =>
      previous.snappedDeltaMinutes === snapped &&
      previous.dragOverDoctorId === dragOverDoctorId &&
      previous.pointerRatioWithinColumn === location.pointerRatioWithinColumn
        ? previous
        : {
            snappedDeltaMinutes: snapped,
            dragOverDoctorId,
            pointerRatioWithinColumn: location.pointerRatioWithinColumn
          }
    );
  };

  const updateMovePointerHover = (
    currentX: number,
    calendarEvent: CalendarEvent
  ) => {
    lastPointerXRef.current = currentX;
    const hoveredDoctorId = getDoctorLocationFromPosition(currentX).doctorId;
    dragOverDoctorIdRef.current = canTransfer
      ? hoveredDoctorId
      : (calendarEvent.dentistId ?? null);
    props.setTargetDoctorId(canTransfer ? hoveredDoctorId : null);
  };

  useDndMonitor({
    onDragStart(event) {
      const { calendarEvent, type } = readDragPayload(event.active);
      if (!calendarEvent || !type) return;

      isDraggingRef.current = true;
      setDragType(type);

      if (type === 'move') {
        setActiveEvent(calendarEvent);
        const initialRect = event.active.rect.current.initial;
        const initialCenterX =
          initialRect != null ? initialRect.left + initialRect.width / 2 : null;
        const initialLocation =
          initialCenterX !== null
            ? getDoctorLocationFromPosition(initialCenterX)
            : {
                doctorId: calendarEvent.dentistId ?? null,
                pointerRatioWithinColumn: null as number | null
              };
        const dragOverDoctorId =
          initialLocation.doctorId ?? calendarEvent.dentistId ?? null;

        setMovePreview({
          snappedDeltaMinutes: 0,
          dragOverDoctorId,
          pointerRatioWithinColumn: initialLocation.pointerRatioWithinColumn
        });
        snappedDeltaMinutesRef.current = 0;
        hasDragConflictRef.current = false;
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
        const activatorEvent = event.activatorEvent;
        if (activatorEvent) {
          const clientX = getActivatorClientX(activatorEvent);
          if (clientX !== undefined) {
            updateMovePointerHover(clientX + event.delta.x, calendarEvent);
          }
        }
        hasDragConflictRef.current = false;
        snappedDeltaMinutesRef.current = snapped;
        setMovePreviewIfChanged(
          snapped,
          dragOverDoctorIdRef.current,
          lastPointerXRef.current
        );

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
        const activatorEvent = event.activatorEvent;
        if (activatorEvent) {
          const clientX = getActivatorClientX(activatorEvent);
          if (clientX !== undefined) {
            props.setTargetDoctorId(
              canTransfer
                ? getDoctorLocationFromPosition(clientX + event.delta.x)
                    .doctorId
                : null
            );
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

        const location = getDoctorLocationFromPosition(pointerX);
        const effective = canTransfer ? location.doctorId : null;
        dragOverDoctorIdRef.current = effective;
        props.setTargetDoctorId(effective);
        setMovePreview((previous) =>
          previous.dragOverDoctorId === effective &&
          previous.pointerRatioWithinColumn ===
            location.pointerRatioWithinColumn
            ? previous
            : {
                ...previous,
                dragOverDoctorId: effective,
                pointerRatioWithinColumn: location.pointerRatioWithinColumn
              }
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
    getDoctorLocationFromPosition,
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
    dragOverDoctorIdRef,
    isDraggingRef
  };
}
