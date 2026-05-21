import type { CalendarEvent } from '@/@types/common/big-calendar';
import type { PendingVisitCreateSelection } from '@/stores/pending-visit-create';
import { mapVisitCalendarColor } from '@/utils/common/visit-status';

export const PENDING_VISIT_CREATE_EVENT_ID = '__pending_visit_create__';

export function pendingVisitCreateMatchesEvent(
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

function isPendingVisitCreatePlaceholderEvent(event: CalendarEvent): boolean {
  return event.id === PENDING_VISIT_CREATE_EVENT_ID;
}

export function hasPendingVisitCreateMatchingEvent(
  events: readonly CalendarEvent[],
  selection: PendingVisitCreateSelection | null
): boolean {
  if (!selection) {
    return false;
  }

  return events.some(
    (event) =>
      !isPendingVisitCreatePlaceholderEvent(event) &&
      pendingVisitCreateMatchesEvent(selection, event)
  );
}

interface BuildPendingVisitCreateCalendarEventOptions {
  selection: PendingVisitCreateSelection;
  patientLabel: string;
  dentistName: string;
}

export function buildPendingVisitCreateCalendarEvent(
  options: BuildPendingVisitCreateCalendarEventOptions
): CalendarEvent {
  const { selection, patientLabel, dentistName } = options;

  return {
    id: PENDING_VISIT_CREATE_EVENT_ID,
    title: null,
    startDate: selection.startDate,
    endDate: selection.endDate,
    patientName: patientLabel,
    color: mapVisitCalendarColor('scheduled', null, false),
    description: '',
    user: {
      id: selection.dentistId ?? 'unknown',
      name: dentistName,
      picturePath: null
    },
    dentistId: selection.dentistId ?? undefined,
    visitId: null,
    invoiceId: null,
    invoiceStatus: null,
    isReadOnly: true,
    readOnlyReasons: [],
    isLate: false,
    lateByMinutes: null,
    patientArrived: false,
    patientArrivedAt: null,
    status: 'scheduled'
  };
}

export function appendPendingVisitCreatePlaceholderEvent(
  events: CalendarEvent[],
  selection: PendingVisitCreateSelection | null,
  options: {
    patientLabel: string;
    resolveDentistName: (dentistId: string | null | undefined) => string;
  }
): CalendarEvent[] {
  if (
    !selection ||
    events.some(isPendingVisitCreatePlaceholderEvent) ||
    hasPendingVisitCreateMatchingEvent(events, selection)
  ) {
    return events;
  }

  return [
    ...events,
    buildPendingVisitCreateCalendarEvent({
      selection,
      patientLabel: options.patientLabel,
      dentistName: options.resolveDentistName(selection.dentistId)
    })
  ];
}
