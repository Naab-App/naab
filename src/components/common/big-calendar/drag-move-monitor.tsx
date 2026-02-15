import type { CalendarEvent } from '@/@types/common/big-calendar';
import { useDndMonitor } from '@dnd-kit/core';
import { parseISO } from 'date-fns';
import { isVisitInvoiceLocked } from '@/utils/common/visit-status';

interface DragMoveMonitorProps {
  onPreviewDeltaChange: (delta: number) => void;
  calculateSnappedMinutes: (deltaY: number, originalStartDate: Date) => number;
}

function isEventEditLocked(event: CalendarEvent | null | undefined): boolean {
  if (!event) return false;

  return Boolean(event.isReadOnly) || isVisitInvoiceLocked(event.invoiceStatus);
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
        const snapped = props.calculateSnappedMinutes(
          event.delta.y,
          originalStart
        );

        props.onPreviewDeltaChange(snapped);
      }
    }
  });

  return null;
}
