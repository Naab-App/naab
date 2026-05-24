import { useCallback, useEffect, useState } from 'react';
import type { CalendarEvent } from '@/@types/common/big-calendar';

export function usePatientArrivalOptimistic(events: CalendarEvent[]) {
  const [pendingPatientArrivalByEventId, setPendingPatientArrivalByEventId] =
    useState<Map<string, boolean>>(() => new Map());

  const setPendingPatientArrival = useCallback(
    (eventId: CalendarEvent['id'], patientArrived: boolean) => {
      setPendingPatientArrivalByEventId((prev) => {
        const next = new Map(prev);
        next.set(String(eventId), patientArrived);

        return next;
      });
    },
    []
  );

  const getEffectivePatientArrived = useCallback(
    (event: CalendarEvent) => {
      const key = String(event.id);
      if (!pendingPatientArrivalByEventId.has(key)) {
        return event.patientArrived ?? !!event.patientArrivedAt;
      }

      return pendingPatientArrivalByEventId.get(key) ?? false;
    },
    [pendingPatientArrivalByEventId]
  );

  useEffect(() => {
    setPendingPatientArrivalByEventId((prev) => {
      if (prev.size === 0) return prev;
      const eventById = new Map(
        events.map((event) => [String(event.id), event] as const)
      );
      const next = new Map(prev);
      let changed = false;
      for (const [id, pendingArrived] of [...next.entries()]) {
        const ev = eventById.get(id);
        if (!ev) {
          next.delete(id);
          changed = true;

          continue;
        }

        const serverArrived = ev.patientArrived ?? !!ev.patientArrivedAt;
        if (pendingArrived === serverArrived) {
          next.delete(id);
          changed = true;
        }
      }

      return changed ? next : prev;
    });
  }, [events]);

  return {
    getEffectivePatientArrived,
    setPendingPatientArrival
  };
}
