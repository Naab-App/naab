import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CalendarEvent } from '@/@types/common/big-calendar';
import type { DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import { addDays, addMinutes, differenceInMinutes, parseISO } from 'date-fns';
import {
  MINUTES_PER_SNAP,
  calculateSnappedMoveMinutes,
  calculateSnappedResizeMinutes,
  calculateSnappedResizeTopMinutes,
  getPixelsPerHour
} from '@/utils/common/big-calendar';
import { hapticCommit, hapticDragPick } from '@/utils/common/haptics';
import { deriveCalendarEventLateAndColor } from '@/utils/common/visit-status';

interface PendingMoveOverride {
  startDate: string;
  endDate: string;
  dentistId?: string;
  setAt: number;
}

interface PendingResizeOverride {
  startDate?: string;
  endDate: string;
  setAt: number;
}

export interface ActiveMoveLaneSnapshot {
  eventId: CalendarEvent['id'];
  orderedEventIds: CalendarEvent['id'][];
  overlayWidthPx?: number;
  overlayHeightPx?: number;
  targetStartDate?: Date;
  targetEndDate?: Date;
}

type DragInteractionType = 'move' | 'resize' | 'resize-top';

const DEFAULT_DRAG_DURATION_MINUTES = MINUTES_PER_SNAP * 2;
const PENDING_OVERRIDE_CONFIRMATION_MS = 5000;
const PENDING_OVERRIDE_EXPIRATION_MS = 30000;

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

function pruneExpiredOverrides<T extends { setAt: number }>(
  prev: Map<CalendarEvent['id'], T>
): Map<CalendarEvent['id'], T> {
  const now = Date.now();
  const next = new Map(prev);
  let changed = false;
  prev.forEach((override, eventId) => {
    if (now - override.setAt >= PENDING_OVERRIDE_EXPIRATION_MS) {
      next.delete(eventId);
      changed = true;
    }
  });

  return changed ? next : prev;
}

function resolveOverrideDate(
  move: PendingMoveOverride | undefined,
  resize: PendingResizeOverride | undefined,
  field: 'start' | 'end',
  fallback: string
): string {
  const moveValue = field === 'start' ? move?.startDate : move?.endDate;
  const resizeValue = field === 'start' ? resize?.startDate : resize?.endDate;
  if (move && resize && resizeValue !== undefined) {
    return move.setAt >= resize.setAt
      ? field === 'start'
        ? move.startDate
        : move.endDate
      : resizeValue;
  }

  return moveValue ?? resizeValue ?? fallback;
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
  const [pendingMoves, setPendingMoves] = useState<
    Map<CalendarEvent['id'], PendingMoveOverride>
  >(new Map());
  const [pendingResizes, setPendingResizes] = useState<
    Map<CalendarEvent['id'], PendingResizeOverride>
  >(new Map());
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
  const eventsForDragRef = useRef<CalendarEvent[]>(props.events);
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

  const calculateSnappedMinutes = useCallback(
    (deltaY: number, originalStartDate: Date) =>
      calculateSnappedMoveMinutes(deltaY, originalStartDate, pixelsPerHour),
    [pixelsPerHour]
  );

  const calculateResizeMinutes = useCallback(
    (deltaY: number, calendarEvent: CalendarEvent | null) => {
      if (!calendarEvent) return snapRawMinutes(deltaY, pixelsPerHour);
      const startDate = parseISO(calendarEvent.startDate);
      const endDate = parseISO(calendarEvent.endDate);

      return calculateSnappedResizeMinutes(
        deltaY,
        endDate,
        startDate,
        pixelsPerHour
      );
    },
    [pixelsPerHour]
  );

  const calculateResizeTopMinutes = useCallback(
    (deltaY: number, calendarEvent: CalendarEvent | null) => {
      if (!calendarEvent) return snapRawMinutes(deltaY, pixelsPerHour);
      const startDate = parseISO(calendarEvent.startDate);
      const endDate = parseISO(calendarEvent.endDate);

      return calculateSnappedResizeTopMinutes(
        deltaY,
        startDate,
        endDate,
        pixelsPerHour
      );
    },
    [pixelsPerHour]
  );

  const clearPendingResizeForEvent = useCallback(
    (eventId: CalendarEvent['id']) => {
      setPendingResizes((prev) => {
        if (!prev.has(eventId)) return prev;
        const next = new Map(prev);
        next.delete(eventId);

        return next;
      });
    },
    []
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
    activeMoveLaneSnapshotRef.current = null;
    setDraggedOverlayPreviewWidth(null);
    setDraggedOverlayPreviewHeight(null);
  }, [clearActiveEventId, setTargetDoctorId]);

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
        const snappedMinutes = calculateSnappedMinutes(
          event.delta.y,
          originalStart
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
        const snappedMinutes = resizeTop
          ? calculateResizeTopMinutes(event.delta.y, calendarEvent ?? null)
          : calculateResizeMinutes(event.delta.y, calendarEvent ?? null);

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
      calculateSnappedMinutes,
      calculateResizeMinutes,
      calculateResizeTopMinutes,
      clearPendingResizeForEvent,
      endInteraction,
      resetMoveDragChrome,
      props.onEventDrop,
      props.onEventResize,
      props.onEventDoctorChange,
      props.rangeDays,
      props.direction,
      setTargetDoctorId
    ]
  );

  const handleDragCancel = useCallback(() => {
    headerShieldRectRef.current = null;
    endInteraction({ clearActiveId: 'immediate' });
    setActiveEvent(null);
    setTargetDoctorId(null);
    activeMoveLaneSnapshotRef.current = null;
    setDraggedOverlayPreviewWidth(null);
    setDraggedOverlayPreviewHeight(null);
  }, [endInteraction, setTargetDoctorId]);

  const applyPendingOverrides = useCallback(
    (event: CalendarEvent): CalendarEvent => {
      const moveOverride = pendingMoves.get(event.id);
      const resizeOverride = pendingResizes.get(event.id);
      if (!moveOverride && !resizeOverride) return event;

      const overrideDoctor = moveOverride?.dentistId
        ? props.doctorById.get(moveOverride.dentistId)
        : undefined;
      const startDate = resolveOverrideDate(
        moveOverride,
        resizeOverride,
        'start',
        event.startDate
      );
      const endDate = resolveOverrideDate(
        moveOverride,
        resizeOverride,
        'end',
        event.endDate
      );
      const lateFields = deriveCalendarEventLateAndColor({
        status: event.status,
        effectiveScheduledAt: parseISO(startDate),
        effectiveEndAt: parseISO(endDate),
        patientArrived: event.patientArrived ?? !!event.patientArrivedAt,
        now: new Date()
      });

      return {
        ...event,
        startDate,
        endDate,
        dentistId: moveOverride?.dentistId ?? event.dentistId,
        lateByMinutes: lateFields.lateByMinutes,
        isLate: lateFields.isLate,
        color: lateFields.color,
        user: moveOverride?.dentistId
          ? {
              ...event.user,
              id: moveOverride.dentistId,
              name: overrideDoctor?.name ?? event.user.name,
              picturePath: overrideDoctor?.avatar ?? event.user.picturePath
            }
          : event.user
      };
    },
    [props.doctorById, pendingMoves, pendingResizes]
  );

  useEffect(() => {
    if (pendingMoves.size === 0) return;
    const now = Date.now();
    setPendingMoves((prev) => {
      const next = new Map(prev);
      let changed = false;
      props.events.forEach((event) => {
        const override = next.get(event.id);
        if (
          override &&
          ((override.startDate === event.startDate &&
            override.endDate === event.endDate &&
            (override.dentistId === undefined ||
              override.dentistId === event.dentistId) &&
            now - override.setAt >= PENDING_OVERRIDE_CONFIRMATION_MS) ||
            now - override.setAt >= PENDING_OVERRIDE_EXPIRATION_MS)
        ) {
          next.delete(event.id);
          changed = true;
        }
      });

      return changed ? next : prev;
    });
  }, [props.events, pendingMoves.size]);

  useEffect(() => {
    if (pendingResizes.size === 0) return;
    const now = Date.now();
    setPendingResizes((prev) => {
      const next = new Map(prev);
      let changed = false;
      props.events.forEach((event) => {
        const override = next.get(event.id);
        if (
          override &&
          ((override.endDate === event.endDate &&
            (override.startDate === undefined ||
              override.startDate === event.startDate) &&
            now - override.setAt >= PENDING_OVERRIDE_CONFIRMATION_MS) ||
            now - override.setAt >= PENDING_OVERRIDE_EXPIRATION_MS)
        ) {
          next.delete(event.id);
          changed = true;
        }
      });

      return changed ? next : prev;
    });
  }, [props.events, pendingResizes.size]);

  useEffect(() => {
    if (pendingMoves.size === 0 && pendingResizes.size === 0) return;
    const intervalId = setInterval(() => {
      setPendingMoves(pruneExpiredOverrides);
      setPendingResizes(pruneExpiredOverrides);
    }, 1000);

    return () => clearInterval(intervalId);
  }, [pendingMoves.size, pendingResizes.size]);

  useEffect(() => {
    eventsForDragRef.current = props.events;
  }, [props.events]);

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
      eventsForDragRef,
      pixelsPerHour,
      setTargetDoctorId,
      setActiveMoveLaneSnapshot,
      handleDragStart,
      handleDragEnd,
      handleDragCancel,
      calculateSnappedMinutes,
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
      calculateSnappedMinutes,
      applyPendingOverrides
    ]
  );
}
