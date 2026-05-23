import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ActiveMoveLaneSnapshot } from '@/@types/common/components/big-calendar/active-move-lane-snapshot';
import type { CalendarEvent } from '@/@types/common/big-calendar';
import type { DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import { addDays, addMinutes, differenceInMinutes, parseISO } from 'date-fns';
import { useCalendarPendingOverrides } from '@/hooks/common/big-calendar/calendar-pending-overrides';
import {
  MINUTES_PER_SNAP,
  calculateSnappedMoveMinutes,
  calculateSnappedResizeMinutes,
  calculateSnappedResizeTopMinutes,
  getPixelsPerHour
} from '@/utils/common/big-calendar';
import { hapticCommit, hapticDragPick } from '@/utils/common/haptics';

type DragInteractionType = 'move' | 'resize' | 'resize-top';

const DEFAULT_DRAG_DURATION_MINUTES = MINUTES_PER_SNAP * 2;

function isEventEditLocked(event: CalendarEvent | null | undefined): boolean {
  return !!event?.isReadOnly;
}

function getMoveDurationMinutes(calendarEvent: CalendarEvent): number {
  const duration = differenceInMinutes(
    parseISO(calendarEvent.endDate),
    parseISO(calendarEvent.startDate)
  );

  return !Number.isFinite(duration) || duration <= 0
    ? DEFAULT_DRAG_DURATION_MINUTES
    : duration;
}

function getDragPayload(
  active: DragStartEvent['active'] | DragEndEvent['active']
) {
  const data = active.data.current;

  return {
    calendarEvent: data?.event as CalendarEvent | undefined,
    type: data?.type as DragInteractionType | undefined,
    getHeight: data?.getHeight as (() => number) | undefined
  };
}

function snapRawMinutes(deltaY: number, pixelsPerHour: number): number {
  const rawMinutes = (deltaY / pixelsPerHour) * 60;

  return Math.round(rawMinutes / MINUTES_PER_SNAP) * MINUTES_PER_SNAP;
}

interface CalendarDragHandlersPropsHook {
  calendarZoom: number;
  direction: 'ltr' | 'rtl';
  rangeDays: number | undefined;
  events: CalendarEvent[];
  doctorById: Map<string, { id: string; name: string; avatar: string | null }>;
  headerRef: React.RefObject<HTMLDivElement | null>;
  onEventDrop?: (
    event: CalendarEvent,
    newStartDate: Date,
    newEndDate: Date
  ) => void;
  onEventResize?: (
    event: CalendarEvent,
    newStartDate: Date,
    newEndDate: Date
  ) => void;
  onEventDoctorChange?: (
    event: CalendarEvent,
    newDoctorId: string,
    newStartDate: Date,
    newEndDate: Date
  ) => void;
}

export function useCalendarDragHandlers(props: CalendarDragHandlersPropsHook) {
  const pixelsPerHour = getPixelsPerHour(props.calendarZoom);
  const [activeEvent, setActiveEvent] = useState<CalendarEvent | null>(null);
  const [activeEventId, setActiveEventId] = useState<
    CalendarEvent['id'] | null
  >(null);
  const [draggedOverlaySize, setDraggedOverlaySize] = useState({
    height: 0,
    width: 0
  });
  const [isDraggingEvent, setIsDraggingEvent] = useState(false);
  const [isEventInteractionActive, setIsEventInteractionActive] =
    useState(false);
  const {
    pendingMoves,
    setPendingMoves,
    pendingResizes,
    setPendingResizes,
    clearPendingResizeForEvent,
    applyPendingOverrides
  } = useCalendarPendingOverrides({
    events: props.events,
    doctorById: props.doctorById
  });
  const [sessionOverlapOrderByEventId, setSessionOverlapOrderByEventId] =
    useState<Map<CalendarEvent['id'], number>>(new Map());
  const [draggedOverlayPreviewWidth, setDraggedOverlayPreviewWidth] = useState<
    number | null
  >(null);
  const [draggedOverlayPreviewHeight, setDraggedOverlayPreviewHeight] =
    useState<number | null>(null);

  const headerShieldRectRef = useRef<DOMRect | null>(null);
  const clearActiveEventIdRafRef = useRef<number | null>(null);
  const targetDoctorIdRef = useRef<string | null>(null);
  const activeMoveLaneSnapshotRef = useRef<ActiveMoveLaneSnapshot | null>(null);

  const setTargetDoctorId = useCallback((doctorId: string | null) => {
    targetDoctorIdRef.current = doctorId;
  }, []);

  const setActiveMoveLaneSnapshot = useCallback(
    (snapshot: ActiveMoveLaneSnapshot | null) => {
      activeMoveLaneSnapshotRef.current = snapshot;
      setDraggedOverlayPreviewWidth(snapshot?.overlayWidthPx ?? null);
      setDraggedOverlayPreviewHeight(snapshot?.overlayHeightPx ?? null);
    },
    []
  );

  const clearActiveEventId = useCallback((when: 'immediate' | 'nextFrame') => {
    if (clearActiveEventIdRafRef.current !== null) {
      cancelAnimationFrame(clearActiveEventIdRafRef.current);
      clearActiveEventIdRafRef.current = null;
    }
    if (when === 'immediate') {
      setActiveEventId(null);

      return;
    }
    clearActiveEventIdRafRef.current = requestAnimationFrame(() => {
      clearActiveEventIdRafRef.current = null;
      setActiveEventId(null);
    });
  }, []);

  useEffect(() => {
    return () => {
      if (clearActiveEventIdRafRef.current !== null) {
        cancelAnimationFrame(clearActiveEventIdRafRef.current);
      }
    };
  }, []);

  const calculateResizeSnappedMinutes = useCallback(
    (
      deltaY: number,
      calendarEvent: CalendarEvent | null,
      edge: 'bottom' | 'top'
    ) => {
      if (!calendarEvent) return snapRawMinutes(deltaY, pixelsPerHour);
      const startDate = parseISO(calendarEvent.startDate);
      const endDate = parseISO(calendarEvent.endDate);

      return edge === 'top'
        ? calculateSnappedResizeTopMinutes(
            deltaY,
            startDate,
            endDate,
            pixelsPerHour
          )
        : calculateSnappedResizeMinutes(
            deltaY,
            endDate,
            startDate,
            pixelsPerHour
          );
    },
    [pixelsPerHour]
  );

  const endInteraction = useCallback(
    (options?: { clearActiveId?: 'immediate' | 'nextFrame' }) => {
      setIsEventInteractionActive(false);
      setIsDraggingEvent(false);
      if (options?.clearActiveId) {
        clearActiveEventId(options.clearActiveId);
      }
    },
    [clearActiveEventId]
  );

  const resetMoveDragChrome = useCallback(() => {
    setActiveEvent(null);
    clearActiveEventId('nextFrame');
    setTargetDoctorId(null);
    setActiveMoveLaneSnapshot(null);
  }, [clearActiveEventId, setTargetDoctorId, setActiveMoveLaneSnapshot]);

  const handleDragStart = useCallback(
    (event: DragStartEvent) => {
      const { calendarEvent, type, getHeight } = getDragPayload(event.active);
      if (!calendarEvent || !type || isEventEditLocked(calendarEvent)) return;

      hapticDragPick();
      headerShieldRectRef.current =
        props.headerRef.current?.getBoundingClientRect() ?? null;
      setIsEventInteractionActive(true);
      setIsDraggingEvent(true);

      if (type !== 'move') return;

      if (clearActiveEventIdRafRef.current !== null) {
        cancelAnimationFrame(clearActiveEventIdRafRef.current);
        clearActiveEventIdRafRef.current = null;
      }
      setActiveEvent(calendarEvent);
      setActiveEventId(calendarEvent.id);
      const initialRect = event.active.rect.current.initial;
      setDraggedOverlaySize({
        height: initialRect?.height ?? getHeight?.() ?? 0,
        width: initialRect?.width ?? 0
      });
    },
    [props.headerRef]
  );

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      headerShieldRectRef.current = null;
      const { calendarEvent, type } = getDragPayload(event.active);

      if (calendarEvent && isEventEditLocked(calendarEvent)) {
        endInteraction({ clearActiveId: 'immediate' });
        setActiveEvent(null);
        setTargetDoctorId(null);

        return;
      }

      if (type === 'move') {
        const moveLaneSnapshot =
          activeMoveLaneSnapshotRef.current?.eventId === calendarEvent?.id
            ? activeMoveLaneSnapshotRef.current
            : null;
        const gridElement = document.querySelector(
          '[data-calendar-grid]'
        ) as HTMLElement;
        const renderedRangeDays =
          gridElement?.childElementCount ?? props.rangeDays ?? 1;
        let dayOffset = 0;

        if (gridElement && renderedRangeDays > 1) {
          const columnWidth = gridElement.offsetWidth / renderedRangeDays;
          const deltaX =
            props.direction === 'rtl' ? -event.delta.x : event.delta.x;
          const rawOffset = Math.round(deltaX / columnWidth);
          dayOffset = Math.max(
            -(renderedRangeDays - 1),
            Math.min(renderedRangeDays - 1, rawOffset)
          );
        }

        const originalStart = calendarEvent
          ? parseISO(calendarEvent.startDate)
          : new Date();
        const originalEnd = calendarEvent
          ? parseISO(calendarEvent.endDate)
          : new Date();
        const snappedMinutes = calculateSnappedMoveMinutes(
          event.delta.y,
          originalStart,
          pixelsPerHour
        );
        const currentTargetDoctorId = targetDoctorIdRef.current;
        const doctorChanged =
          !!currentTargetDoctorId &&
          !!calendarEvent?.dentistId &&
          currentTargetDoctorId !== calendarEvent.dentistId;
        const hasSnapshotTimeChange = !!(
          moveLaneSnapshot?.targetStartDate &&
          moveLaneSnapshot?.targetEndDate &&
          (moveLaneSnapshot.targetStartDate.getTime() !==
            originalStart.getTime() ||
            moveLaneSnapshot.targetEndDate.getTime() !== originalEnd.getTime())
        );
        const hasTimeChange =
          hasSnapshotTimeChange || snappedMinutes !== 0 || dayOffset !== 0;

        let pendingCallback: (() => void) | null = null;

        if (calendarEvent && (hasTimeChange || doctorChanged)) {
          const duration = getMoveDurationMinutes(calendarEvent);
          const newStartDate =
            moveLaneSnapshot?.targetStartDate ??
            addMinutes(addDays(originalStart, dayOffset), snappedMinutes);
          const newEndDate =
            moveLaneSnapshot?.targetEndDate ??
            addMinutes(newStartDate, duration);
          const pendingMove = {
            startDate: newStartDate.toISOString(),
            endDate: newEndDate.toISOString(),
            setAt: Date.now()
          };

          if (doctorChanged && props.onEventDoctorChange) {
            clearPendingResizeForEvent(calendarEvent.id);
            setPendingMoves((prev) => {
              const next = new Map(prev);
              next.set(calendarEvent.id, {
                ...pendingMove,
                dentistId: currentTargetDoctorId
              });

              return next;
            });
            pendingCallback = () =>
              props.onEventDoctorChange!(
                calendarEvent,
                currentTargetDoctorId,
                newStartDate,
                newEndDate
              );
          } else if (hasTimeChange) {
            clearPendingResizeForEvent(calendarEvent.id);
            setPendingMoves((prev) => {
              const next = new Map(prev);
              next.set(calendarEvent.id, pendingMove);

              return next;
            });
            pendingCallback = () =>
              props.onEventDrop?.(calendarEvent, newStartDate, newEndDate);
          }
        }

        setSessionOverlapOrderByEventId((previous) => {
          if (!calendarEvent) return previous;

          const next = new Map(previous);
          if (
            !moveLaneSnapshot ||
            moveLaneSnapshot.orderedEventIds.length <= 1
          ) {
            next.delete(calendarEvent.id);

            return next.size === previous.size ? previous : next;
          }

          moveLaneSnapshot.orderedEventIds.forEach((eventId, index) => {
            next.set(eventId, index);
          });

          return next;
        });
        endInteraction();
        resetMoveDragChrome();
        if (pendingCallback) hapticCommit();
        pendingCallback?.();
      } else if (type === 'resize' || type === 'resize-top') {
        const resizeTop = type === 'resize-top';
        const snappedMinutes = calculateResizeSnappedMinutes(
          event.delta.y,
          calendarEvent ?? null,
          resizeTop ? 'top' : 'bottom'
        );

        let resizeCallback: (() => void) | null = null;

        if (calendarEvent && snappedMinutes !== 0) {
          const originalStart = parseISO(calendarEvent.startDate);
          const originalEnd = parseISO(calendarEvent.endDate);
          const newStartDate = resizeTop
            ? addMinutes(originalStart, snappedMinutes)
            : originalStart;
          const newEndDate = resizeTop
            ? originalEnd
            : addMinutes(originalEnd, snappedMinutes);

          if (
            resizeTop
              ? newStartDate >= originalEnd
              : newEndDate <= originalStart
          ) {
            endInteraction();

            return;
          }

          setPendingResizes((prev) => {
            const next = new Map(prev);
            next.set(calendarEvent.id, {
              startDate: resizeTop ? newStartDate.toISOString() : undefined,
              endDate: newEndDate.toISOString(),
              setAt: Date.now()
            });

            return next;
          });
          resizeCallback = () =>
            props.onEventResize?.(calendarEvent, newStartDate, newEndDate);
        }

        endInteraction({ clearActiveId: 'immediate' });
        if (resizeCallback) hapticCommit();
        resizeCallback?.();
      } else {
        endInteraction({ clearActiveId: 'immediate' });
      }
    },
    [
      calculateResizeSnappedMinutes,
      clearPendingResizeForEvent,
      endInteraction,
      resetMoveDragChrome,
      props.onEventDrop,
      props.onEventResize,
      props.onEventDoctorChange,
      props.rangeDays,
      props.direction,
      pixelsPerHour,
      setTargetDoctorId
    ]
  );

  const handleDragCancel = useCallback(() => {
    headerShieldRectRef.current = null;
    endInteraction({ clearActiveId: 'immediate' });
    setActiveEvent(null);
    setTargetDoctorId(null);
    setActiveMoveLaneSnapshot(null);
  }, [endInteraction, setTargetDoctorId, setActiveMoveLaneSnapshot]);

  const resolvedActiveEvent = useMemo(() => {
    if (activeEventId === null) return null;
    const fresh = props.events.find((e) => e.id === activeEventId);

    return fresh ? applyPendingOverrides(fresh) : activeEvent;
  }, [activeEventId, props.events, applyPendingOverrides, activeEvent]);

  return useMemo(
    () => ({
      activeEvent: resolvedActiveEvent,
      activeEventId,
      draggedOverlaySize,
      isDraggingEvent,
      isEventInteractionActive,
      pendingMoves,
      pendingResizes,
      sessionOverlapOrderByEventId,
      draggedOverlayPreviewWidth,
      draggedOverlayPreviewHeight,
      headerShieldRectRef,
      pixelsPerHour,
      setTargetDoctorId,
      setActiveMoveLaneSnapshot,
      handleDragStart,
      handleDragEnd,
      handleDragCancel,
      applyPendingOverrides
    }),
    [
      resolvedActiveEvent,
      activeEventId,
      draggedOverlaySize,
      isDraggingEvent,
      isEventInteractionActive,
      pendingMoves,
      pendingResizes,
      sessionOverlapOrderByEventId,
      draggedOverlayPreviewWidth,
      draggedOverlayPreviewHeight,
      pixelsPerHour,
      setTargetDoctorId,
      setActiveMoveLaneSnapshot,
      handleDragStart,
      handleDragEnd,
      handleDragCancel,
      applyPendingOverrides
    ]
  );
}
