import type { CalendarEvent } from '@/@types/common/big-calendar';

export type NavigationDirection = 'previous' | 'next';

export type SlotSearchDirection = 'both' | 'forward' | 'backward';

export interface EventDateRange {
  start: Date;
  end: Date;
}

export type CalendarEventTimeLike = Pick<
  CalendarEvent,
  'startDate' | 'endDate'
>;

export type CalendarEventTimeLikeWithId = CalendarEventTimeLike &
  Pick<CalendarEvent, 'id'>;

export interface OverlapPosition {
  column: number;
  totalColumns: number;
}

export interface ForcedOverlapLane {
  eventId: CalendarEvent['id'];
  laneIndex: number;
}

export interface OverlapCluster {
  eventIds: CalendarEvent['id'][];
  totalColumns: number;
}

export interface CalculateOverlapLayoutOptions {
  orderOverrides?: ReadonlyMap<CalendarEvent['id'], number>;
  forcedLane?: ForcedOverlapLane | null;
}

export interface OverlapLayoutResult {
  positions: Map<CalendarEvent['id'], OverlapPosition>;
  clustersByEventId: Map<CalendarEvent['id'], OverlapCluster>;
}

export interface OverlapLayoutEntry {
  event: CalendarEventTimeLikeWithId;
  index: number;
  start: Date;
  end: Date;
}

export type ResizeBoundaryMode = 'day' | 'none';
