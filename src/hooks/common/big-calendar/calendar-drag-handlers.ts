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

const DEFAULT_DRAG_DURATION_MINUTES = MINUTES_PER_SNAP * 2;
const PENDING_OVERRIDE_CONFIRMATION_MS = 5000;
const PENDING_OVERRIDE_EXPIRATION_MS = 30000;

function isEventEditLocked(event: CalendarEvent | null | undefined): boolean {
  if (!event) return false;

  return Boolean(event.isReadOnly);
}

function getMoveDurationMinutes(calendarEvent: CalendarEvent): number {
  const originalStart = parseISO(calendarEvent.startDate);
  const originalEnd = parseISO(calendarEvent.endDate);
  const duration = differenceInMinutes(originalEnd, originalStart);
  if (!Number.isFinite(duration) || duration <= 0) {
    return DEFAULT_DRAG_DURATION_MINUTES;
  }

  return duration;
}

interface UseCalendarDragHandlersOptions {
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

export function useCalendarDragHandlers(props: UseCalendarDragHandlersOptions) {
  const pixelsPerHour = getPixelsPerHour(props.calendarZoom);
  const [activeEvent, setActiveEvent] = useState<CalendarEvent | null>(null);
  const [activeEventId, setActiveEventId] = useState<
    CalendarEvent['id'] | null
  >(null);
  const [draggedOverlaySize, setDraggedOverlaySize] = useState({
    height: 0,
    width: 0
  });
  const [previewDeltaMinutes, setPreviewDeltaMinutes] = useState(0);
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

  const clearActiveEventIdImmediately = useCallback(() => {
    if (clearActiveEventIdRafRef.current !== null) {
      cancelAnimationFrame(clearActiveEventIdRafRef.current);
      clearActiveEventIdRafRef.current = null;
    }
    setActiveEventId(null);
  }, []);

  const clearActiveEventIdNextFrame = useCallback(() => {
    if (clearActiveEventIdRafRef.current !== null) {
      cancelAnimationFrame(clearActiveEventIdRafRef.current);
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
    (deltaY: number, originalStartDate: Date): number => {
      return calculateSnappedMoveMinutes(
        deltaY,
        originalStartDate,
        pixelsPerHour
      );
    },
    [pixelsPerHour]
  );

  const calculateResizeMinutes = useCallback(
    (deltaY: number, calendarEvent: CalendarEvent | null): number => {
      if (!calendarEvent) {
        const rawMinutes = (deltaY / pixelsPerHour) * 60;

        return Math.round(rawMinutes / MINUTES_PER_SNAP) * MINUTES_PER_SNAP;
      }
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
    (deltaY: number, calendarEvent: CalendarEvent | null): number => {
      if (!calendarEvent) {
        const rawMinutes = (deltaY / pixelsPerHour) * 60;

        return Math.round(rawMinutes / MINUTES_PER_SNAP) * MINUTES_PER_SNAP;
      }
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

  const handleDragStart = useCallback(
    (event: DragStartEvent) => {
      const calendarEvent = event.active.data.current?.event as
        | CalendarEvent
        | undefined;
      const type = event.active.data.current?.type as
        | 'move'
        | 'resize'
        | 'resize-top'
        | undefined;
      const getHeight = event.active.data.current?.getHeight as
        | (() => number)
        | undefined;

      if (!calendarEvent || !type || isEventEditLocked(calendarEvent)) {
        return;
      }

      hapticDragPick();

      headerShieldRectRef.current =
        props.headerRef.current?.getBoundingClientRect() ?? null;
      setIsEventInteractionActive(true);
      setIsDraggingEvent(true);

      if (type === 'move') {
        if (clearActiveEventIdRafRef.current !== null) {
          cancelAnimationFrame(clearActiveEventIdRafRef.current);
          clearActiveEventIdRafRef.current = null;
        }
        setActiveEvent(calendarEvent);
        setActiveEventId(calendarEvent.id);
        const initialRect = event.active.rect.current.initial;
        const measuredHeight = initialRect?.height ?? getHeight?.() ?? 0;
        const measuredWidth = initialRect?.width ?? 0;
        setDraggedOverlaySize({
          height: measuredHeight,
          width: measuredWidth
        });
        setPreviewDeltaMinutes(0);
      }
    },
    [props.headerRef]
  );

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      headerShieldRectRef.current = null;
      const calendarEvent = event.active.data.current?.event as
        | CalendarEvent
        | undefined;
      const type = event.active.data.current?.type as
        | 'move'
        | 'resize'
        | 'resize-top'
        | undefined;

      if (calendarEvent && isEventEditLocked(calendarEvent)) {
        setIsEventInteractionActive(false);
        setIsDraggingEvent(false);
        setActiveEvent(null);
        clearActiveEventIdImmediately();
        setTargetDoctorId(null);
        setPreviewDeltaMinutes(0);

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

        const originalDoctorId = calendarEvent?.dentistId;
        const currentTargetDoctorId = targetDoctorIdRef.current;
        const doctorChanged =
          currentTargetDoctorId &&
          originalDoctorId &&
          currentTargetDoctorId !== originalDoctorId;
        const hasSnapshotTimeChange = Boolean(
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

          if (doctorChanged && props.onEventDoctorChange) {
            setPendingResizes((prev) => {
              if (!prev.has(calendarEvent.id)) return prev;
              const next = new Map(prev);
              next.delete(calendarEvent.id);

              return next;
            });
            setPendingMoves((prev) => {
              const next = new Map(prev);
              next.set(calendarEvent.id, {
                startDate: newStartDate.toISOString(),
                endDate: newEndDate.toISOString(),
                dentistId: currentTargetDoctorId,
                setAt: Date.now()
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
            setPendingResizes((prev) => {
              if (!prev.has(calendarEvent.id)) return prev;
              const next = new Map(prev);
              next.delete(calendarEvent.id);

              return next;
            });
            setPendingMoves((prev) => {
              const next = new Map(prev);
              next.set(calendarEvent.id, {
                startDate: newStartDate.toISOString(),
                endDate: newEndDate.toISOString(),
                setAt: Date.now()
              });

              return next;
            });
            pendingCallback = () =>
              props.onEventDrop?.(calendarEvent, newStartDate, newEndDate);
          }
        }

        setSessionOverlapOrderByEventId((previous) => {
          if (!calendarEvent) {
            return previous;
          }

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
        setIsEventInteractionActive(false);
        setIsDraggingEvent(false);
        setActiveEvent(null);
        clearActiveEventIdNextFrame();
        setTargetDoctorId(null);
        setPreviewDeltaMinutes(0);
        activeMoveLaneSnapshotRef.current = null;
        setDraggedOverlayPreviewWidth(null);
        setDraggedOverlayPreviewHeight(null);

        if (pendingCallback) {
          hapticCommit();
        }
        pendingCallback?.();
      } else if (type === 'resize') {
        const snappedMinutes = calculateResizeMinutes(
          event.delta.y,
          calendarEvent ?? null
        );

        let resizeCallback: (() => void) | null = null;

        if (calendarEvent && snappedMinutes !== 0) {
          const originalEnd = parseISO(calendarEvent.endDate);
          const newEndDate = addMinutes(originalEnd, snappedMinutes);

          const originalStart = parseISO(calendarEvent.startDate);
          if (newEndDate <= originalStart) {
            setIsEventInteractionActive(false);
            setIsDraggingEvent(false);

            return;
          }

          setPendingResizes((prev) => {
            const next = new Map(prev);
            next.set(calendarEvent.id, {
              endDate: newEndDate.toISOString(),
              setAt: Date.now()
            });

            return next;
          });
          resizeCallback = () =>
            props.onEventResize?.(calendarEvent, originalStart, newEndDate);
        }

        setIsEventInteractionActive(false);
        setIsDraggingEvent(false);
        clearActiveEventIdImmediately();
        if (resizeCallback) {
          hapticCommit();
        }
        resizeCallback?.();
      } else if (type === 'resize-top') {
        const snappedMinutes = calculateResizeTopMinutes(
          event.delta.y,
          calendarEvent ?? null
        );

        let resizeCallback: (() => void) | null = null;

        if (calendarEvent && snappedMinutes !== 0) {
          const originalStart = parseISO(calendarEvent.startDate);
          const newStartDate = addMinutes(originalStart, snappedMinutes);

          const originalEnd = parseISO(calendarEvent.endDate);
          if (newStartDate >= originalEnd) {
            setIsEventInteractionActive(false);
            setIsDraggingEvent(false);

            return;
          }

          setPendingResizes((prev) => {
            const next = new Map(prev);
            next.set(calendarEvent.id, {
              startDate: newStartDate.toISOString(),
              endDate: originalEnd.toISOString(),
              setAt: Date.now()
            });

            return next;
          });
          resizeCallback = () =>
            props.onEventResize?.(calendarEvent, newStartDate, originalEnd);
        }

        setIsEventInteractionActive(false);
        setIsDraggingEvent(false);
        clearActiveEventIdImmediately();
        if (resizeCallback) {
          hapticCommit();
        }
        resizeCallback?.();
      } else {
        setIsEventInteractionActive(false);
        setIsDraggingEvent(false);
        clearActiveEventIdImmediately();
      }
    },
    [
      calculateSnappedMinutes,
      calculateResizeMinutes,
      calculateResizeTopMinutes,
      clearActiveEventIdImmediately,
      clearActiveEventIdNextFrame,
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
    setIsEventInteractionActive(false);
    setIsDraggingEvent(false);
    setActiveEvent(null);
    clearActiveEventIdImmediately();
    setTargetDoctorId(null);
    setPreviewDeltaMinutes(0);
    activeMoveLaneSnapshotRef.current = null;
    setDraggedOverlayPreviewWidth(null);
    setDraggedOverlayPreviewHeight(null);
  }, [clearActiveEventIdImmediately, setTargetDoctorId]);

  const handlePreviewDeltaChange = useCallback((delta: number) => {
    setPreviewDeltaMinutes(delta);
  }, []);

  const applyPendingOverrides = useCallback(
    (event: CalendarEvent): CalendarEvent => {
      const moveOverride = pendingMoves.get(event.id);
      const resizeOverride = pendingResizes.get(event.id);
      if (!moveOverride && !resizeOverride) return event;
      const overrideDoctor = moveOverride?.dentistId
        ? props.doctorById.get(moveOverride.dentistId)
        : undefined;
      const resizeStartDate = resizeOverride?.startDate;
      const startDate =
        moveOverride && resizeStartDate
          ? moveOverride.setAt >= resizeOverride.setAt
            ? moveOverride.startDate
            : resizeStartDate
          : (moveOverride?.startDate ?? resizeStartDate ?? event.startDate);
      const resizeEndDate = resizeOverride?.endDate;
      const endDate =
        moveOverride && resizeEndDate
          ? moveOverride.setAt >= resizeOverride.setAt
            ? moveOverride.endDate
            : resizeEndDate
          : (moveOverride?.endDate ?? resizeEndDate ?? event.endDate);

      const effectiveScheduledAt = parseISO(startDate);
      const effectiveEndAt = parseISO(endDate);
      const lateFields = deriveCalendarEventLateAndColor({
        status: event.status,
        effectiveScheduledAt,
        effectiveEndAt,
        patientArrivedAtIso: event.patientArrivedAt,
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
    setPendingMoves((prev) => {
      const next = new Map(prev);
      let changed = false;
      const now = Date.now();
      props.events.forEach((event) => {
        const override = next.get(event.id);
        const hasMatchingOverride =
          override !== undefined &&
          override.startDate === event.startDate &&
          override.endDate === event.endDate &&
          (override.dentistId === undefined ||
            override.dentistId === event.dentistId);
        if (
          override &&
          ((hasMatchingOverride &&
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
    setPendingResizes((prev) => {
      const next = new Map(prev);
      let changed = false;
      const now = Date.now();
      props.events.forEach((event) => {
        const override = next.get(event.id);
        if (!override) return;
        const endMatches = override.endDate === event.endDate;
        const startMatches =
          override.startDate === undefined ||
          override.startDate === event.startDate;
        const isConfirmed = endMatches && startMatches;
        if (
          (isConfirmed &&
            now - override.setAt >= PENDING_OVERRIDE_CONFIRMATION_MS) ||
          now - override.setAt >= PENDING_OVERRIDE_EXPIRATION_MS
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
      const now = Date.now();
      setPendingMoves((prev) => {
        if (prev.size === 0) return prev;
        const next = new Map(prev);
        let changed = false;
        prev.forEach((override, eventId) => {
          if (now - override.setAt >= PENDING_OVERRIDE_EXPIRATION_MS) {
            next.delete(eventId);
            changed = true;
          }
        });

        return changed ? next : prev;
      });
      setPendingResizes((prev) => {
        if (prev.size === 0) return prev;
        const next = new Map(prev);
        let changed = false;
        prev.forEach((override, eventId) => {
          if (now - override.setAt >= PENDING_OVERRIDE_EXPIRATION_MS) {
            next.delete(eventId);
            changed = true;
          }
        });

        return changed ? next : prev;
      });
    }, 1000);

    return () => {
      clearInterval(intervalId);
    };
  }, [pendingMoves.size, pendingResizes.size]);

  useEffect(() => {
    eventsForDragRef.current = props.events;
  }, [props.events]);

  const resolvedActiveEvent = useMemo(() => {
    if (activeEventId === null) {
      return null;
    }
    const fresh = props.events.find((e) => e.id === activeEventId);
    if (fresh) {
      return applyPendingOverrides(fresh);
    }

    return activeEvent;
  }, [activeEventId, props.events, applyPendingOverrides, activeEvent]);

  return useMemo(
    () => ({
      activeEvent: resolvedActiveEvent,
      activeEventId,
      draggedOverlaySize,
      previewDeltaMinutes,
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
      handlePreviewDeltaChange,
      calculateSnappedMinutes,
      applyPendingOverrides
    }),
    [
      resolvedActiveEvent,
      activeEventId,
      draggedOverlaySize,
      previewDeltaMinutes,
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
      handlePreviewDeltaChange,
      calculateSnappedMinutes,
      applyPendingOverrides
    ]
  );
}
