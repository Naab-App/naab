import { useCallback, useEffect, useMemo, useState } from 'react';
import type { CalendarEvent } from '@/@types/common/big-calendar';

function isEventEditLocked(event: CalendarEvent | null | undefined): boolean {
  if (!event) return false;

  return Boolean(event.isReadOnly);
}

interface UseEventSelectionOptions {
  filteredEvents: CalendarEvent[];
  eventsWithOverrides: CalendarEvent[];
  onEventsDelete?: (events: CalendarEvent[]) => void;
}

export function useEventSelection(props: UseEventSelectionOptions) {
  const [selectedEventIds, setSelectedEventIds] = useState<
    Set<CalendarEvent['id']>
  >(() => new Set());

  const selectedEvents = useMemo(() => {
    if (selectedEventIds.size === 0) return [];

    return props.eventsWithOverrides.filter((event) =>
      selectedEventIds.has(event.id)
    );
  }, [props.eventsWithOverrides, selectedEventIds]);

  const isEventSelected = useCallback(
    (eventId: CalendarEvent['id']) => selectedEventIds.has(eventId),
    [selectedEventIds]
  );

  const toggleEventSelection = useCallback((event: CalendarEvent) => {
    setSelectedEventIds((prev) => {
      const next = new Set(prev);
      if (next.has(event.id)) {
        next.delete(event.id);
      } else {
        next.add(event.id);
      }

      return next;
    });
  }, []);

  const clearSelectedEvents = useCallback(() => {
    setSelectedEventIds((prev) => (prev.size === 0 ? prev : new Set()));
  }, []);

  const deleteSelectedEvents = useCallback(() => {
    if (!props.onEventsDelete || selectedEventIds.size === 0) return;
    const deletableEvents = selectedEvents.filter(
      (event) => !isEventEditLocked(event)
    );
    if (deletableEvents.length === 0) return;
    props.onEventsDelete(deletableEvents);
    clearSelectedEvents();
  }, [
    props.onEventsDelete,
    selectedEventIds.size,
    selectedEvents,
    clearSelectedEvents
  ]);

  useEffect(() => {
    setSelectedEventIds((prev) => {
      if (prev.size === 0) return prev;
      const visibleIds = new Set(props.filteredEvents.map((event) => event.id));
      const next = new Set(Array.from(prev).filter((id) => visibleIds.has(id)));

      return next.size === prev.size ? prev : next;
    });
  }, [props.filteredEvents]);

  return useMemo(
    () => ({
      selectedEventIds,
      selectedEvents,
      isEventSelected,
      toggleEventSelection,
      clearSelectedEvents,
      deleteSelectedEvents
    }),
    [
      selectedEventIds,
      selectedEvents,
      isEventSelected,
      toggleEventSelection,
      clearSelectedEvents,
      deleteSelectedEvents
    ]
  );
}
