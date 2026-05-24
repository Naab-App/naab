import type { CalendarEvent } from '@/@types/common/big-calendar';
import type { PendingVisitCreateSelection } from '@/stores/pending-visit-create';

function pendingVisitCreateMatchesEvent(
  selection: PendingVisitCreateSelection,
  event: CalendarEvent
): boolean {
  if (selection.dentistId && event.dentistId !== selection.dentistId) {
    return false;
  }

  return (
    event.startDate === selection.startDate &&
    event.endDate === selection.endDate
  );
}

export function hasPendingVisitCreateMatchingEvent(
  events: readonly CalendarEvent[],
  selection: PendingVisitCreateSelection | null
): boolean {
  if (!selection) {
    return false;
  }

  return events.some((event) =>
    pendingVisitCreateMatchesEvent(selection, event)
  );
}
