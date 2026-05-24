import { type CSSProperties, type RefObject, useReducer, useRef } from 'react';
import type { CalendarEvent } from '@/@types/common/big-calendar';
import { useDndMonitor } from '@dnd-kit/core';
import { addDays, addMinutes, differenceInMinutes, parseISO } from 'date-fns';
import { useCalendarContext } from '@/components/common/big-calendar/calendar-context';
import { EventDropIndicator } from '@/components/common/big-calendar/dnd/event-drop-indicator';
import type { CalendarDayWindow } from '@/utils/common/big-calendar-segments';
import { buildEventRenderSegments } from '@/utils/common/big-calendar-segments';

interface RangeDropOverlayLayerProps {
  activeEvent: CalendarEvent | null;
  dragType: 'move' | 'resize' | 'resize-top' | null;
  rangeDayWindows: CalendarDayWindow[];
  gridStyle: CSSProperties;
  snappedDeltaMinutesRef: RefObject<number>;
  dayOffsetRef: RefObject<number>;
  hasDragConflictRef: RefObject<boolean>;
  firstHour: number;
  lastHour: number;
  timeZone?: string;
}

const DRAG_SNAPSHOT_RESET = {
  snappedDelta: 0,
  dayOffset: 0,
  hasDragConflict: false
};

export function RangeDropOverlayLayer(props: RangeDropOverlayLayerProps) {
  const calendar = useCalendarContext();
  const [, forceRender] = useReducer((x: number) => x + 1, 0);
  const lastRenderedRef = useRef({ ...DRAG_SNAPSHOT_RESET });

  const resetDragSnapshot = () => {
    lastRenderedRef.current = { ...DRAG_SNAPSHOT_RESET };
    forceRender();
  };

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
    onDragStart: forceRender,
    onDragEnd: resetDragSnapshot,
    onDragCancel: resetDragSnapshot
  });

  if (!props.activeEvent || props.dragType !== 'move') {
    return null;
  }

  const snappedDelta = props.snappedDeltaMinutesRef.current;
  const dayOffset = props.dayOffsetRef.current;
  const hasDragConflict = props.hasDragConflictRef.current;

  lastRenderedRef.current = { snappedDelta, dayOffset, hasDragConflict };

  const eventStart = parseISO(props.activeEvent.startDate);
  const eventEnd = parseISO(props.activeEvent.endDate);
  const duration = differenceInMinutes(eventEnd, eventStart);
  if (duration <= 0) {
    return null;
  }

  const visibleRangeMinutes = (props.lastHour - props.firstHour) * 60;
  if (visibleRangeMinutes <= 0) {
    return null;
  }

  const movedStart = addMinutes(addDays(eventStart, dayOffset), snappedDelta);
  const movedEnd = addMinutes(movedStart, duration);
  const overlaySegments = buildEventRenderSegments(
    [
      {
        ...props.activeEvent,
        startDate: movedStart.toISOString(),
        endDate: movedEnd.toISOString()
      }
    ],
    props.rangeDayWindows,
    props.timeZone
  );
  if (overlaySegments.length === 0) {
    return null;
  }

  const segmentByDayKey = new Map(
    overlaySegments.map((segment) => [segment.dayKey, segment] as const)
  );
  const firstHourMinutes = props.firstHour * 60;

  return (
    <div
      className="pointer-events-none absolute inset-0 grid overflow-hidden"
      style={props.gridStyle}
    >
      {props.rangeDayWindows.map((dayWindow) => {
        const segment = segmentByDayKey.get(dayWindow.dayKey);
        if (!segment) {
          return <div key={dayWindow.dayKey} className="relative" />;
        }

        const topMinutes = segment.startMinutes - firstHourMinutes;
        const durationMinutes = segment.endMinutes - segment.startMinutes;

        return (
          <div key={dayWindow.dayKey} className="relative">
            <div
              className="absolute z-10 px-0.5"
              style={{
                top: `${(topMinutes / visibleRangeMinutes) * 100}%`,
                height: `${(durationMinutes / visibleRangeMinutes) * 100}%`,
                minHeight:
                  calendar.draggedOverlayHeight > 0
                    ? `${calendar.draggedOverlayHeight}px`
                    : undefined
              }}
            >
              <EventDropIndicator hasConflict={hasDragConflict} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
