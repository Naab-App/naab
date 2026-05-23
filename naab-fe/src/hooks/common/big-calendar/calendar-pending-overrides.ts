import { useCallback, useEffect, useState } from 'react';
import type { CalendarEvent } from '@/@types/common/big-calendar';
import { parseISO } from 'date-fns';
import { deriveCalendarEventLateAndColor } from '@/utils/common/visit-status';

export interface PendingMoveOverride {
  startDate: string;
  endDate: string;
  dentistId?: string;
  setAt: number;
}

export interface PendingResizeOverride {
  startDate?: string;
  endDate: string;
  setAt: number;
}

const PENDING_OVERRIDE_CONFIRMATION_MS = 5000;
const PENDING_OVERRIDE_EXPIRATION_MS = 30000;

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

interface CalendarPendingOverridesPropsHook {
  events: CalendarEvent[];
  doctorById: Map<string, { id: string; name: string; avatar: string | null }>;
}

export function useCalendarPendingOverrides(
  props: CalendarPendingOverridesPropsHook
) {
  const [pendingMoves, setPendingMoves] = useState<
    Map<CalendarEvent['id'], PendingMoveOverride>
  >(new Map());
  const [pendingResizes, setPendingResizes] = useState<
    Map<CalendarEvent['id'], PendingResizeOverride>
  >(new Map());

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

  return {
    pendingMoves,
    setPendingMoves,
    pendingResizes,
    setPendingResizes,
    clearPendingResizeForEvent,
    applyPendingOverrides
  };
}
