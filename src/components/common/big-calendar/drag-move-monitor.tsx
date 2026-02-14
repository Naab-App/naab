import type { CalendarEvent } from '@/@types/common/big-calendar';
import { useDndMonitor } from '@dnd-kit/core';
import { addMinutes, differenceInMinutes, parseISO } from 'date-fns';
import {
  MINUTES_PER_SNAP,
  findNearestAvailableSlot,
  getConflictingEvents
} from '@/utils/common/big-calendar';
import { isVisitInvoiceLocked } from '@/utils/common/visit-status';

interface DragMoveMonitorProps {
  onPreviewDeltaChange: (delta: number) => void;
  calculateSnappedMinutes: (deltaY: number, originalStartDate: Date) => number;
  getEvents: () => CalendarEvent[];
  getTargetDoctorId: () => string | null;
}

const DEFAULT_DRAG_DURATION_MINUTES = MINUTES_PER_SNAP * 2;

function isEventEditLocked(event: CalendarEvent | null | undefined): boolean {
  if (!event) return false;

  return Boolean(event.isReadOnly) || isVisitInvoiceLocked(event.invoiceStatus);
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

export function DragMoveMonitor(props: DragMoveMonitorProps) {
  useDndMonitor({
    onDragMove(event) {
      const calendarEvent = event.active.data.current?.event as
        | CalendarEvent
        | undefined;
      const type = event.active.data.current?.type as
        | 'move'
        | 'resize'
        | undefined;

      if (
        type === 'move' &&
        calendarEvent &&
        !isEventEditLocked(calendarEvent)
      ) {
        const originalStart = parseISO(calendarEvent.startDate);
        const duration = getMoveDurationMinutes(calendarEvent);
        const events = props.getEvents();
        let snapped = props.calculateSnappedMinutes(
          event.delta.y,
          originalStart
        );

        const effectiveDentistId =
          props.getTargetDoctorId() ?? calendarEvent.dentistId;
        const proposedStart = addMinutes(originalStart, snapped);
        const proposedEnd = addMinutes(proposedStart, duration);

        const conflicts = getConflictingEvents(
          events,
          proposedStart,
          proposedEnd,
          effectiveDentistId,
          calendarEvent.patientId,
          calendarEvent.id
        );

        if (conflicts.length > 0) {
          const adjustedStart = findNearestAvailableSlot(
            events,
            proposedStart,
            duration,
            effectiveDentistId,
            calendarEvent.patientId,
            calendarEvent.id,
            'both'
          );

          if (adjustedStart) {
            snapped = differenceInMinutes(adjustedStart, originalStart);
          }
        }

        props.onPreviewDeltaChange(snapped);
      }
    }
  });

  return null;
}
