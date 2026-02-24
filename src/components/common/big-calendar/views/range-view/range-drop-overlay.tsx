import { type RefObject, useReducer, useRef } from 'react';
import type { CalendarEvent } from '@/@types/common/big-calendar';
import { useDndMonitor } from '@dnd-kit/core';
import { differenceInMinutes, parseISO } from 'date-fns';
import { EventDropIndicator } from '@/components/common/big-calendar/dnd/event-drop-indicator';
import {
  getDateKeyInTimeZone,
  getTimePartsInTimeZone
} from '@/utils/common/time-zone';

interface RangeDropOverlayLayerProps {
  activeEvent: CalendarEvent | null;
  dragType: 'move' | 'resize' | 'resize-top' | null;
  rangeDateKeys: string[];
  rangeDays: number;
  gridStyle: React.CSSProperties;
  snappedDeltaMinutesRef: RefObject<number>;
  dayOffsetRef: RefObject<number>;
  hasDragConflictRef: RefObject<boolean>;
  firstHour: number;
  lastHour: number;
  timeZone?: string;
  pixelsPerHour: number;
}

export function RangeDropOverlayLayer(props: RangeDropOverlayLayerProps) {
  const pixelsPerMinute = props.pixelsPerHour / 60;
  const [, forceRender] = useReducer((x: number) => x + 1, 0);
  const lastRenderedRef = useRef({
    snappedDelta: 0,
    dayOffset: 0,
    hasDragConflict: false
  });

  useDndMonitor({
    onDragMove() {
      const cur = lastRenderedRef.current;
      const nextSnap = props.snappedDeltaMinutesRef.current;
      const nextDayOffset = props.dayOffsetRef.current;
      const nextConflict = props.hasDragConflictRef.current;
      if (
        cur.snappedDelta !== nextSnap ||
        cur.dayOffset !== nextDayOffset ||
        cur.hasDragConflict !== nextConflict
      ) {
        forceRender();
      }
    },
    onDragStart() {
      forceRender();
    },
    onDragEnd() {
      lastRenderedRef.current = {
        snappedDelta: 0,
        dayOffset: 0,
        hasDragConflict: false
      };
      forceRender();
    },
    onDragCancel() {
      lastRenderedRef.current = {
        snappedDelta: 0,
        dayOffset: 0,
        hasDragConflict: false
      };
      forceRender();
    }
  });

  if (!props.activeEvent || props.dragType !== 'move') return null;

  const snappedDelta = props.snappedDeltaMinutesRef.current;
  const dayOffset = props.dayOffsetRef.current;
  const hasDragConflict = props.hasDragConflictRef.current;

  lastRenderedRef.current = {
    snappedDelta,
    dayOffset,
    hasDragConflict
  };

  const eventStart = parseISO(props.activeEvent.startDate);
  const eventEnd = parseISO(props.activeEvent.endDate);
  const duration = differenceInMinutes(eventEnd, eventStart);

  const eventDayKey = props.timeZone
    ? getDateKeyInTimeZone(eventStart, props.timeZone)
    : `${eventStart.getFullYear()}-${String(eventStart.getMonth() + 1).padStart(2, '0')}-${String(eventStart.getDate()).padStart(2, '0')}`;

  const eventDayIndex = props.rangeDateKeys.indexOf(eventDayKey);
  if (eventDayIndex === -1) return null;

  const targetDayIndex = eventDayIndex + dayOffset;
  if (targetDayIndex < 0 || targetDayIndex >= props.rangeDays) return null;

  const { hour: startHour, minute: startMinute } = props.timeZone
    ? getTimePartsInTimeZone(eventStart, props.timeZone)
    : { hour: eventStart.getHours(), minute: eventStart.getMinutes() };
  const startMinutes = startHour * 60 + startMinute;
  const firstHourMinutes = props.firstHour * 60;
  const visibleRangeMinutes = (props.lastHour - props.firstHour) * 60;
  const topMinutes = startMinutes - firstHourMinutes;

  const top = (topMinutes / visibleRangeMinutes) * 100;
  const height = (duration / visibleRangeMinutes) * 100;

  return (
    <div
      className="pointer-events-none absolute inset-0 grid"
      style={props.gridStyle}
    >
      {Array.from({ length: props.rangeDays }, (_, i) => (
        <div key={i} className="relative">
          {i === targetDayIndex && (
            <div
              className="absolute z-10 px-0.5 py-1"
              style={{
                top: `${top}%`,
                height: `${height}%`,
                left: '0%',
                width: '100%'
              }}
            >
              <EventDropIndicator
                snappedOffsetY={snappedDelta * pixelsPerMinute}
                dayOffset={0}
                hasConflict={hasDragConflict}
              />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
