import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CalendarEvent } from '@/@types/common/big-calendar';
import type { DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import { addDays, addMinutes, differenceInMinutes, parseISO } from 'date-fns';
import {
  MINUTES_PER_SNAP,
  calculateSnappedMoveMinutes,
  calculateSnappedResizeMinutes,
  calculateSnappedResizeTopMinutes,
  getPixelsPerHour,
  readDragPayload,
  snapRawMinutes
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

function reconcilePendingOverrides<T extends { setAt: number }>(
  prev: Map<CalendarEvent['id'], T>,
  events: CalendarEvent[],
  isConfirmed: (override: T, event: CalendarEvent) => boolean
): Map<CalendarEvent['id'], T> {
  const now = Date.now();
  const next = new Map(prev);
  let changed = false;

  for (const event of events) {
    const override = next.get(event.id);
    if (!override) continue;

    if (
      (isConfirmed(override, event) &&
        now - override.setAt >= PENDING_OVERRIDE_CONFIRMATION_MS) ||
      now - override.setAt >= PENDING_OVERRIDE_EXPIRATION_MS
    ) {
      next.delete(event.id);
      changed = true;
    }
  }

  return changed ? next : prev;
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
  const headerShieldRectRef = useRef<DOMRect | null>(null);
  const clearActiveEventIdRafRef = useRef<number | null>(null);
  const targetDoctorIdRef = useRef<string | null>(null);

  const setTargetDoctorId = useCallback((doctorId: string | null) => {
    targetDoctorIdRef.current = doctorId;
  }, []);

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
  }, [clearActiveEventId, setTargetDoctorId]);

  const handleDragStart = useCallback(
    (event: DragStartEvent) => {
      const { calendarEvent, type, getHeight } = readDragPayload(event.active);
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
      const { calendarEvent, type } = readDragPayload(event.active);

      if (calendarEvent && isEventEditLocked(calendarEvent)) {
        endInteraction({ clearActiveId: 'immediate' });
        setActiveEvent(null);
        setTargetDoctorId(null);

        return;
      }

      if (type === 'move') {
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
        const snappedMinutes = calculateSnappedMinutes(
          event.delta.y,
          originalStart
        );
        const currentTargetDoctorId = targetDoctorIdRef.current;
        const doctorChanged =
          !!currentTargetDoctorId &&
          !!calendarEvent?.dentistId &&
          currentTargetDoctorId !== calendarEvent.dentistId;
        const hasTimeChange = snappedMinutes !== 0 || dayOffset !== 0;

        let pendingCallback: (() => void) | null = null;

        if (calendarEvent && (hasTimeChange || doctorChanged)) {
          const duration = getMoveDurationMinutes(calendarEvent);
          const newStartDate = addMinutes(
            addDays(originalStart, dayOffset),
            snappedMinutes
          );
          const newEndDate = addMinutes(newStartDate, duration);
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

    setPendingMoves((prev) =>
      reconcilePendingOverrides(
        prev,
        props.events,
        (override, event) =>
          override.startDate === event.startDate &&
          override.endDate === event.endDate &&
          (override.dentistId === undefined ||
            override.dentistId === event.dentistId)
      )
    );
  }, [props.events, pendingMoves.size]);

  useEffect(() => {
    if (pendingResizes.size === 0) return;

    setPendingResizes((prev) =>
      reconcilePendingOverrides(
        prev,
        props.events,
        (override, event) =>
          override.endDate === event.endDate &&
          (override.startDate === undefined ||
            override.startDate === event.startDate)
      )
    );
  }, [props.events, pendingResizes.size]);

  useEffect(() => {
    if (pendingMoves.size === 0 && pendingResizes.size === 0) return;
    const intervalId = setInterval(() => {
      setPendingMoves(pruneExpiredOverrides);
      setPendingResizes(pruneExpiredOverrides);
    }, 1000);

    return () => clearInterval(intervalId);
  }, [pendingMoves.size, pendingResizes.size]);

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
      headerShieldRectRef,
      pixelsPerHour,
      setTargetDoctorId,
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
      pixelsPerHour,
      setTargetDoctorId,
      handleDragStart,
      handleDragEnd,
      handleDragCancel,
      applyPendingOverrides
    ]
  );
}
