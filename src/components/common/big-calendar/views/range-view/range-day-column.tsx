import { memo, useCallback, useMemo } from 'react';
import type { CalendarEvent, WorkingHours } from '@/@types/common/big-calendar';
import { useCalendarContext } from '@/components/common/big-calendar/calendar-context';
import { DraggableEventBadge } from '@/components/common/big-calendar/dnd/draggable-event-badge';
import {
  getPersistedDragToCreatePreviewStyle,
  useDragToCreate
} from '@/hooks/common/use-drag-to-create';
import { usePendingVisitCreateStore } from '@/stores/pending-visit-create';
import {
  CLICK_SLOTS_PER_HOUR,
  CLICK_SLOT_MINUTES,
  DEFAULT_PIXELS_PER_HOUR,
  isWorkingHour
} from '@/utils/common/big-calendar';
import type { CalendarEventRenderSegment } from '@/utils/common/big-calendar-segments';
import { cn } from '@/utils/common/cn';

function getRangeEventStyle(
  segment: CalendarEventRenderSegment,
  firstHour: number,
  lastHour: number,
  position: { column: number; totalColumns: number }
): {
  top: string;
  height: string;
  left: string;
  width: string;
} {
  const startMinutes = segment.startMinutes;
  const duration = segment.endMinutes - segment.startMinutes;
  const firstHourMinutes = firstHour * 60;
  const visibleRangeMinutes = (lastHour - firstHour) * 60;
  const topMinutes = startMinutes - firstHourMinutes;

  const top = (topMinutes / visibleRangeMinutes) * 100;
  const height = (duration / visibleRangeMinutes) * 100;

  const width = 100 / position.totalColumns;
  const left = position.column * width;

  return {
    top: `${top}%`,
    height: `${height}%`,
    left: `${left}%`,
    width: `${width}%`
  };
}

export { getRangeEventStyle };

function calculateSegmentOverlapPositions(
  segments: CalendarEventRenderSegment[]
): Map<CalendarEvent['id'], { column: number; totalColumns: number }> {
  if (segments.length === 0) {
    return new Map();
  }

  const sortedSegments = [...segments].sort((a, b) => {
    if (a.startDate !== b.startDate) {
      return Date.parse(a.startDate) - Date.parse(b.startDate);
    }

    return Date.parse(a.endDate) - Date.parse(b.endDate);
  });

  const segmentColumns = new Map<CalendarEvent['id'], number>();
  const columnEndTimes: Date[] = [];

  for (const segment of sortedSegments) {
    const segmentStart = new Date(segment.startDate);
    const segmentEnd = new Date(segment.endDate);
    let assignedColumn = -1;

    for (let col = 0; col < columnEndTimes.length; col += 1) {
      if (columnEndTimes[col] <= segmentStart) {
        assignedColumn = col;
        break;
      }
    }

    if (assignedColumn === -1) {
      assignedColumn = columnEndTimes.length;
      columnEndTimes.push(segmentEnd);
    } else {
      columnEndTimes[assignedColumn] = segmentEnd;
    }

    segmentColumns.set(segment.id, assignedColumn);
  }

  const result = new Map<
    CalendarEvent['id'],
    { column: number; totalColumns: number }
  >();

  for (const segment of sortedSegments) {
    const segmentStart = new Date(segment.startDate);
    const segmentEnd = new Date(segment.endDate);

    let maxColumn = 0;
    for (const other of sortedSegments) {
      if (other.id === segment.id) {
        const col = segmentColumns.get(other.id) ?? 0;
        maxColumn = Math.max(maxColumn, col);
        continue;
      }

      const otherStart = new Date(other.startDate);
      const otherEnd = new Date(other.endDate);
      const overlaps = segmentStart < otherEnd && segmentEnd > otherStart;
      if (!overlaps) continue;
      maxColumn = Math.max(maxColumn, segmentColumns.get(other.id) ?? 0);
    }

    result.set(segment.id, {
      column: segmentColumns.get(segment.id) ?? 0,
      totalColumns: maxColumn + 1
    });
  }

  return result;
}

interface RangeDayColumnProps {
  day: Date;
  dayKey: string;
  timelineDay: Date;
  hours: number[];
  allSegments: CalendarEventRenderSegment[];
  visibleSegments: CalendarEventRenderSegment[];
  workingHours: WorkingHours;
  timeZone?: string;
  firstHour: number;
  lastHour: number;
  patientsCount: number;
  activeEventId: CalendarEvent['id'] | null;
  dragType: 'move' | 'resize' | 'resize-top' | null;
  resizingEventId: CalendarEvent['id'] | null;
  resizeDeltaMinutes: number;
  resizingTopEventId: CalendarEvent['id'] | null;
  resizeTopDeltaMinutes: number;
  disableDragDrop: boolean;
  pixelsPerHour: number;
  onTimeSlotClick: (day: Date, hour: number, minute: number) => void;
  onTimeSlotRangeSelect?: (
    day: Date,
    startMinute: number,
    endMinute: number
  ) => void;
}

function areHoursEqual(previous: number[], next: number[]) {
  if (previous === next) return true;
  if (previous.length !== next.length) return false;
  for (let i = 0; i < previous.length; i += 1) {
    if (previous[i] !== next[i]) return false;
  }

  return true;
}

function areRangeDayColumnPropsEqual(
  previous: RangeDayColumnProps,
  next: RangeDayColumnProps
) {
  return (
    previous.day === next.day &&
    previous.dayKey === next.dayKey &&
    previous.timelineDay === next.timelineDay &&
    areHoursEqual(previous.hours, next.hours) &&
    previous.allSegments === next.allSegments &&
    previous.visibleSegments === next.visibleSegments &&
    previous.workingHours === next.workingHours &&
    previous.timeZone === next.timeZone &&
    previous.firstHour === next.firstHour &&
    previous.lastHour === next.lastHour &&
    previous.patientsCount === next.patientsCount &&
    (previous.activeEventId ?? null) === (next.activeEventId ?? null) &&
    previous.dragType === next.dragType &&
    previous.resizingEventId === next.resizingEventId &&
    previous.resizeDeltaMinutes === next.resizeDeltaMinutes &&
    previous.resizingTopEventId === next.resizingTopEventId &&
    previous.resizeTopDeltaMinutes === next.resizeTopDeltaMinutes &&
    Boolean(previous.disableDragDrop) === Boolean(next.disableDragDrop) &&
    previous.pixelsPerHour === next.pixelsPerHour &&
    previous.onTimeSlotClick === next.onTimeSlotClick &&
    previous.onTimeSlotRangeSelect === next.onTimeSlotRangeSelect
  );
}

interface RangeTimeSlotGridProps {
  hours: number[];
  dayKey: string;
  timelineDay: Date;
  workingHours: WorkingHours;
  timeZone?: string;
  canCreate: boolean;
  day: Date;
  firstHour: number;
  pixelsPerHour: number;
  onTimeSlotClick: (day: Date, hour: number, minute: number) => void;
  onTimeSlotRangeSelect?: (
    day: Date,
    startMinute: number,
    endMinute: number
  ) => void;
}

const RangeTimeSlotGrid = memo(function RangeTimeSlotGrid(
  props: RangeTimeSlotGridProps
) {
  const calendar = useCalendarContext();
  const { pixelsPerHour, firstHour } = props;
  const { canCreate, onTimeSlotClick, onTimeSlotRangeSelect, day } = props;
  const showHalfHourDivider = pixelsPerHour > DEFAULT_PIXELS_PER_HOUR * 0.3;

  const handleClick = useCallback(
    (hour: number, minute: number) => {
      if (!canCreate) return;
      onTimeSlotClick(day, hour, minute);
    },
    [canCreate, onTimeSlotClick, day]
  );

  const handleRangeSelect = useCallback(
    (startMinute: number, endMinute: number) => {
      onTimeSlotRangeSelect?.(day, startMinute, endMinute);
    },
    [onTimeSlotRangeSelect, day]
  );

  const { containerRef, previewStyle, handleMouseDown, handleSlotClick } =
    useDragToCreate({
      canCreate: canCreate && Boolean(onTimeSlotRangeSelect),
      firstHour,
      pixelsPerHour,
      onRangeSelect: handleRangeSelect,
      onClick: handleClick,
      setEscapeCancelAction: calendar.setEscapeCancelAction
    });
  const pendingVisitCreateSelection = usePendingVisitCreateStore(
    (state) => state.selection
  );
  const persistedPreviewStyle = useMemo(
    () =>
      getPersistedDragToCreatePreviewStyle({
        selection: pendingVisitCreateSelection,
        dayKey: props.dayKey,
        firstHour,
        pixelsPerHour,
        timeZone: props.timeZone
      }),
    [
      firstHour,
      pendingVisitCreateSelection,
      pixelsPerHour,
      props.dayKey,
      props.timeZone
    ]
  );
  const activePreviewStyle = previewStyle ?? persistedPreviewStyle;

  return (
    <div
      ref={containerRef}
      className="absolute inset-0"
      onMouseDown={handleMouseDown}
    >
      {props.hours.map((hour, hourIndex) => {
        const isOffHours = !isWorkingHour(
          props.timelineDay,
          hour,
          props.workingHours,
          props.timeZone
        );

        return (
          <div
            key={hour}
            className={cn(
              'absolute inset-x-0 transition-[height,transform] duration-200 ease-out',
              isOffHours && 'bg-muted/50 calendar-off-hours'
            )}
            style={{
              height: `${pixelsPerHour}px`,
              transform: `translateY(${hourIndex * pixelsPerHour}px)`
            }}
          >
            {hourIndex !== 0 && (
              <div className="pointer-events-none absolute inset-x-0 top-0 border-b border-border/60" />
            )}
            {canCreate &&
              CLICK_SLOT_MINUTES.map((minute) => {
                return (
                  <div
                    key={minute}
                    className="absolute inset-x-0 cursor-pointer transition-[top,height] duration-200 ease-out"
                    style={{
                      top: `${(minute / 60) * pixelsPerHour}px`,
                      height: `${pixelsPerHour / CLICK_SLOTS_PER_HOUR}px`
                    }}
                    onClick={() => handleSlotClick(hour, minute)}
                  />
                );
              })}
            {showHalfHourDivider && (
              <div className="pointer-events-none absolute inset-x-0 top-1/2 border-b border-dashed border-border" />
            )}
          </div>
        );
      })}
      {activePreviewStyle && (
        <div
          className="pointer-events-none absolute inset-x-1 z-20 rounded-md bg-(--primary)/15 border-2 border-(--primary)/40 transition-[top,height] duration-75 ease-out"
          style={activePreviewStyle}
        />
      )}
    </div>
  );
});

export const RangeDayColumn = memo(function RangeDayColumn(
  props: RangeDayColumnProps
) {
  const overlapPositions = useMemo(
    () => calculateSegmentOverlapPositions(props.visibleSegments),
    [props.visibleSegments]
  );

  const canCreate = props.patientsCount > 0;

  return (
    <div className="relative h-full">
      <RangeTimeSlotGrid
        hours={props.hours}
        dayKey={props.dayKey}
        timelineDay={props.timelineDay}
        workingHours={props.workingHours}
        timeZone={props.timeZone}
        canCreate={canCreate}
        day={props.day}
        firstHour={props.firstHour}
        pixelsPerHour={props.pixelsPerHour}
        onTimeSlotClick={props.onTimeSlotClick}
        onTimeSlotRangeSelect={props.onTimeSlotRangeSelect}
      />
      {props.visibleSegments.map((segment) => {
        const position = overlapPositions.get(segment.id) ?? {
          column: 0,
          totalColumns: 1
        };
        const style = getRangeEventStyle(
          segment,
          props.firstHour,
          props.lastHour,
          position
        );
        const isBeingResized =
          props.resizingEventId === segment.id && props.dragType === 'resize';
        const isBeingResizedTop =
          props.resizingTopEventId === segment.id &&
          props.dragType === 'resize-top';

        return (
          <div
            key={segment.segmentKey}
            className="absolute z-10 px-0.5 hover:z-15"
            style={style}
          >
            <DraggableEventBadge
              event={segment.event}
              dragInstanceId={segment.dragInstanceId}
              isResizing={isBeingResized}
              resizeDeltaMinutes={isBeingResized ? props.resizeDeltaMinutes : 0}
              isResizingTop={isBeingResizedTop}
              resizeTopDeltaMinutes={
                isBeingResizedTop ? props.resizeTopDeltaMinutes : 0
              }
              showResizeTopHandle={segment.isStartSegment}
              showResizeBottomHandle={segment.isEndSegment}
              disableInternalResizeLayoutPreview
              disableDragDrop={props.disableDragDrop}
              activeEventId={props.activeEventId}
            />
          </div>
        );
      })}
    </div>
  );
}, areRangeDayColumnPropsEqual);
