import type { CSSProperties, RefObject } from 'react';
import type { CalendarEvent, WorkingHours } from '@/@types/common/big-calendar';
import { CalendarTimeline } from '@/components/common/big-calendar/shared/calendar-timeline';
import { RangeDayColumn } from '@/components/common/big-calendar/views/range-view/range-day-column';
import { RangeDropOverlayLayer } from '@/components/common/big-calendar/views/range-view/range-drop-overlay';
import type {
  CalendarDayWindow,
  CalendarEventRenderSegment
} from '@/utils/common/big-calendar-segments';

const EMPTY_SEGMENTS: CalendarEventRenderSegment[] = [];

interface RangeViewGridBodyProps {
  gridRef: RefObject<HTMLDivElement | null>;
  gridStyle: CSSProperties;
  totalRowsHeight: number;
  rangeDates: Date[];
  rangeDateKeys: string[];
  rangeTimelineDays: Date[];
  rangeDayWindows: CalendarDayWindow[];
  segmentsByDayKey: Map<string, CalendarEventRenderSegment[]>;
  stableVisibleSegmentsByDayKey: Map<string, CalendarEventRenderSegment[]>;
  hours: number[];
  earliestEventHour: number;
  latestEventHour: number;
  pixelsPerHour: number;
  selectedTimeZone: string;
  workingHours: WorkingHours;
  patientsCount: number;
  disableDragDrop: boolean;
  activeEvent: CalendarEvent | null;
  dragType: 'move' | 'resize' | 'resize-top' | null;
  resizingEventId: CalendarEvent['id'] | null;
  resizeDeltaMinutes: number;
  resizingTopEventId: CalendarEvent['id'] | null;
  resizeTopDeltaMinutes: number;
  snappedDeltaMinutesRef: RefObject<number>;
  dayOffsetRef: RefObject<number>;
  hasDragConflictRef: RefObject<boolean>;
  onTimeSlotClick: (day: Date, hour: number, minute: number) => void;
  onTimeSlotRangeSelect?: (
    day: Date,
    startMinute: number,
    endMinute: number
  ) => void;
}

export function RangeViewGridBody(props: RangeViewGridBodyProps) {
  return (
    <div
      className="relative flex-1 border-s transition-[height] duration-200 ease-out"
      style={{ height: `${props.totalRowsHeight}px` }}
    >
      <div
        ref={props.gridRef}
        data-calendar-grid
        className="grid h-full divide-x"
        style={props.gridStyle}
      >
        {props.rangeDates.map((day, dayIndex) => {
          const dayKey = props.rangeDateKeys[dayIndex];
          const allDaySegments =
            props.segmentsByDayKey.get(dayKey) ?? EMPTY_SEGMENTS;
          const visibleDaySegments =
            props.stableVisibleSegmentsByDayKey.get(dayKey) ?? EMPTY_SEGMENTS;
          const timelineDay = props.rangeTimelineDays[dayIndex] ?? day;
          const isResizeTarget =
            props.dragType === 'resize' &&
            props.resizingEventId !== null &&
            visibleDaySegments.some(
              (segment) => segment.id === props.resizingEventId
            );
          const columnResizeDeltaMinutes = isResizeTarget
            ? props.resizeDeltaMinutes
            : 0;
          const isResizeTopTarget =
            props.dragType === 'resize-top' &&
            props.resizingTopEventId !== null &&
            visibleDaySegments.some(
              (segment) => segment.id === props.resizingTopEventId
            );
          const columnResizeTopDeltaMinutes = isResizeTopTarget
            ? props.resizeTopDeltaMinutes
            : 0;

          return (
            <RangeDayColumn
              key={day.toISOString()}
              day={day}
              dayKey={dayKey}
              timelineDay={timelineDay}
              hours={props.hours}
              allSegments={allDaySegments}
              visibleSegments={visibleDaySegments}
              workingHours={props.workingHours}
              timeZone={props.selectedTimeZone}
              firstHour={props.earliestEventHour}
              lastHour={props.latestEventHour}
              patientsCount={props.patientsCount}
              activeEventId={props.activeEvent?.id ?? null}
              dragType={props.dragType}
              resizingEventId={props.resizingEventId}
              resizeDeltaMinutes={columnResizeDeltaMinutes}
              resizingTopEventId={props.resizingTopEventId}
              resizeTopDeltaMinutes={columnResizeTopDeltaMinutes}
              disableDragDrop={props.disableDragDrop}
              onTimeSlotClick={props.onTimeSlotClick}
              onTimeSlotRangeSelect={props.onTimeSlotRangeSelect}
              pixelsPerHour={props.pixelsPerHour}
            />
          );
        })}
      </div>
      <RangeDropOverlayLayer
        activeEvent={props.activeEvent}
        dragType={props.dragType}
        rangeDayWindows={props.rangeDayWindows}
        gridStyle={props.gridStyle}
        snappedDeltaMinutesRef={props.snappedDeltaMinutesRef}
        dayOffsetRef={props.dayOffsetRef}
        hasDragConflictRef={props.hasDragConflictRef}
        firstHour={props.earliestEventHour}
        lastHour={props.latestEventHour}
        timeZone={props.selectedTimeZone}
      />
      <CalendarTimeline
        firstVisibleHour={props.earliestEventHour}
        lastVisibleHour={props.latestEventHour}
        days={props.rangeTimelineDays}
        timeZone={props.selectedTimeZone}
      />
    </div>
  );
}
