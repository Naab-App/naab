import type { CalendarEvent } from '@/@types/common/big-calendar';

export interface ActiveMoveLaneSnapshot {
  eventId: CalendarEvent['id'];
  orderedEventIds: CalendarEvent['id'][];
  overlayWidthPx?: number;
  overlayHeightPx?: number;
  targetStartDate?: Date;
  targetEndDate?: Date;
}
