import { type RefObject, useReducer, useRef } from 'react';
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
  gridStyle: React.CSSProperties;
  snappedDeltaMinutesRef: RefObject<number>;
  dayOffsetRef: RefObject<number>;
  hasDragConflictRef: RefObject<boolean>;
  firstHour: number;
  lastHour: number;
  timeZone?: string;
}

export function RangeDropOverlayLayer(props: RangeDropOverlayLayerProps) {
  const calendar = useCalendarContext();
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
  if (duration <= 0) return null;

  const movedStart = addMinutes(addDays(eventStart, dayOffset), snappedDelta);
  const movedEnd = addMinutes(movedStart, duration);
  const overlayEvent: CalendarEvent = {
    ...props.activeEvent,
    startDate: movedStart.toISOString(),
    endDate: movedEnd.toISOString()
  };
  const overlaySegments = buildEventRenderSegments(
    [overlayEvent],
    props.rangeDayWindows,
    props.timeZone
  );
  if (overlaySegments.length === 0) return null;

  const segmentByDayKey = new Map(
    overlaySegments.map((segment) => [segment.dayKey, segment] as const)
  );
  const firstHourMinutes = props.firstHour * 60;
  const visibleRangeMinutes = (props.lastHour - props.firstHour) * 60;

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
        const top = (topMinutes / visibleRangeMinutes) * 100;
        const height = (durationMinutes / visibleRangeMinutes) * 100;

        return (
          <div key={dayWindow.dayKey} className="relative">
            <div
              className="absolute z-10 px-0.5"
              style={{
                top: `${top}%`,
                height: `${height}%`,
                minHeight:
                  calendar.draggedOverlayHeight > 0
                    ? `${calendar.draggedOverlayHeight}px`
                    : undefined,
                left: '0%',
                width: '100%'
              }}
            >
              <EventDropIndicator
                snappedOffsetY={0}
                dayOffset={0}
                hasConflict={hasDragConflict}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
