import { memo, useCallback, useMemo } from 'react';
import type {
  CalendarDoctor,
  CalendarEvent,
  WorkingHours
} from '@/@types/common/big-calendar';
import { DraggableEventBadge } from '@/components/common/big-calendar/dnd/draggable-event-badge';
import {
  getPersistedDragToCreatePreviewStyle,
  useDragToCreate
} from '@/hooks/common/drag-to-create';
import { usePendingVisitCreateStore } from '@/stores/pending-visit-create';
import { areArraysEqual } from '@/utils/common/arrays';
import {
  CLICK_SLOTS_PER_HOUR,
  CLICK_SLOT_MINUTES,
  DEFAULT_PIXELS_PER_HOUR,
  calculateOverlapLayout,
  getOverlappingEventStyle
} from '@/utils/common/big-calendar';
import type { CalendarEventRenderSegment } from '@/utils/common/big-calendar-segments';
import { cn } from '@/utils/common/cn';

interface DoctorColumnProps {
  doctor: CalendarDoctor;
  hours: number[];
  firstHour: number;
  totalHeight: number;
  allSegments: CalendarEventRenderSegment[];
  visibleSegments: CalendarEventRenderSegment[];
  hasNoVisits: boolean;
  workingHours: WorkingHours;
  selectedDayIndex: number;
  selectedDayKey: string;
  columnWidth: number;
  pixelsPerHour: number;
  timeZone?: string;
  onTimeSlotClick?: (doctorId: string, hour: number, minute: number) => void;
  onTimeSlotRangeSelect?: (
    doctorId: string,
    startMinute: number,
    endMinute: number
  ) => void;
  canCreateInThisColumn?: boolean;
  activeEvent: CalendarEvent | null;
  dragType: 'move' | 'resize' | 'resize-top' | null;
  resizingEventId: CalendarEvent['id'] | null;
  resizeDeltaMinutes: number;
  resizingTopEventId: CalendarEvent['id'] | null;
  resizeTopDeltaMinutes: number;
  disableDragDrop?: boolean;
  sessionOverlapOrderByEventId?: ReadonlyMap<CalendarEvent['id'], number>;
  forcedLaneSelection?: {
    eventId: CalendarEvent['id'];
    laneIndex: number | null;
  } | null;
}

function areDoctorColumnPropsEqual(
  previous: DoctorColumnProps,
  next: DoctorColumnProps
) {
  return (
    previous.doctor.id === next.doctor.id &&
    areArraysEqual(previous.hours, next.hours) &&
    previous.totalHeight === next.totalHeight &&
    previous.allSegments === next.allSegments &&
    previous.visibleSegments === next.visibleSegments &&
    previous.hasNoVisits === next.hasNoVisits &&
    previous.workingHours === next.workingHours &&
    previous.selectedDayIndex === next.selectedDayIndex &&
    previous.selectedDayKey === next.selectedDayKey &&
    previous.columnWidth === next.columnWidth &&
    previous.pixelsPerHour === next.pixelsPerHour &&
    previous.timeZone === next.timeZone &&
    previous.firstHour === next.firstHour &&
    previous.onTimeSlotClick === next.onTimeSlotClick &&
    previous.onTimeSlotRangeSelect === next.onTimeSlotRangeSelect &&
    previous.canCreateInThisColumn === next.canCreateInThisColumn &&
    previous.activeEvent?.id === next.activeEvent?.id &&
    previous.activeEvent?.dentistId === next.activeEvent?.dentistId &&
    previous.dragType === next.dragType &&
    previous.resizingEventId === next.resizingEventId &&
    previous.resizeDeltaMinutes === next.resizeDeltaMinutes &&
    previous.resizingTopEventId === next.resizingTopEventId &&
    previous.resizeTopDeltaMinutes === next.resizeTopDeltaMinutes &&
    !!previous.disableDragDrop === !!next.disableDragDrop &&
    previous.sessionOverlapOrderByEventId ===
      next.sessionOverlapOrderByEventId &&
    previous.forcedLaneSelection?.eventId ===
      next.forcedLaneSelection?.eventId &&
    previous.forcedLaneSelection?.laneIndex ===
      next.forcedLaneSelection?.laneIndex
  );
}

interface TimeSlotGridProps {
  hours: number[];
  firstHour: number;
  workingHours: WorkingHours;
  selectedDayIndex: number;
  selectedDayKey: string;
  canCreateInThisColumn: boolean;
  doctorId: string;
  pixelsPerHour: number;
  timeZone?: string;
  onTimeSlotClick?: (doctorId: string, hour: number, minute: number) => void;
  onTimeSlotRangeSelect?: (
    doctorId: string,
    startMinute: number,
    endMinute: number
  ) => void;
}

const TimeSlotGrid = memo(function TimeSlotGrid(props: TimeSlotGridProps) {
  const {
    canCreateInThisColumn,
    onTimeSlotClick,
    onTimeSlotRangeSelect,
    doctorId,
    firstHour
  } = props;
  const showHalfHourDivider =
    props.pixelsPerHour > DEFAULT_PIXELS_PER_HOUR * 0.3;
  const handleClick = useCallback(
    (hour: number, minute: number) => {
      if (!canCreateInThisColumn) return;
      onTimeSlotClick?.(doctorId, hour, minute);
    },
    [canCreateInThisColumn, onTimeSlotClick, doctorId]
  );

  const handleRangeSelect = useCallback(
    (startMinute: number, endMinute: number) => {
      onTimeSlotRangeSelect?.(doctorId, startMinute, endMinute);
    },
    [onTimeSlotRangeSelect, doctorId]
  );

  const {
    containerRef,
    previewRef,
    handleMouseDown,
    handleTouchStart,
    handleTouchMove,
    handleTouchCancel,
    handleSlotClick
  } = useDragToCreate({
    canCreate: canCreateInThisColumn && !!onTimeSlotRangeSelect,
    firstHour,
    pixelsPerHour: props.pixelsPerHour,
    onRangeSelect: handleRangeSelect,
    onClick: handleClick
  });
  const persistedPreviewStyleKey = usePendingVisitCreateStore((state) => {
    const style = getPersistedDragToCreatePreviewStyle({
      selection: state.selection,
      dayKey: props.selectedDayKey,
      firstHour,
      pixelsPerHour: props.pixelsPerHour,
      timeZone: props.timeZone,
      doctorId
    });

    return style ? `${style.top}|${style.height}` : null;
  });
  const persistedPreviewStyle = useMemo(() => {
    if (!persistedPreviewStyleKey) return null;
    const [top, height] = persistedPreviewStyleKey.split('|');
    if (!top || !height) return null;

    return { top, height };
  }, [persistedPreviewStyleKey]);

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 [&[data-drag-to-create-active=true]_[data-drag-to-create-persisted-preview]]:hidden"
      onMouseDown={handleMouseDown}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchCancel={handleTouchCancel}
    >
      {props.hours.map((hour, hourIndex) => {
        const dayHours = props.workingHours[props.selectedDayIndex];
        const isOffHours =
          !dayHours || hour < dayHours.from || hour >= dayHours.to;

        return (
          <div
            key={hour}
            className={cn('absolute inset-x-0', isOffHours && 'bg-muted/50')}
            style={{
              height: `${props.pixelsPerHour}px`,
              transform: `translateY(${hourIndex * props.pixelsPerHour}px)`
            }}
          >
            {hourIndex !== 0 && (
              <div className="pointer-events-none absolute inset-x-0 top-0 border-b border-border/60" />
            )}
            {CLICK_SLOT_MINUTES.map((minute) => {
              const isClickable = props.canCreateInThisColumn;

              return (
                <div
                  key={minute}
                  className={cn(
                    'absolute inset-x-0',
                    isClickable ? 'cursor-pointer' : 'cursor-default'
                  )}
                  style={{
                    top: `${(minute / 60) * props.pixelsPerHour}px`,
                    height: `${props.pixelsPerHour / CLICK_SLOTS_PER_HOUR}px`
                  }}
                  onClick={
                    isClickable
                      ? () => handleSlotClick(hour, minute)
                      : undefined
                  }
                />
              );
            })}
            {showHalfHourDivider && (
              <div className="pointer-events-none absolute inset-x-0 top-1/2 border-b border-dashed border-border" />
            )}
          </div>
        );
      })}
      {persistedPreviewStyle && (
        <div
          data-drag-to-create-persisted-preview
          className="pointer-events-none absolute inset-x-1 z-20 rounded-md bg-(--primary)/15 border-2 border-(--primary)/40 transition-[top,height] duration-75 ease-out"
          style={persistedPreviewStyle}
        />
      )}
      <div
        ref={previewRef}
        className="pointer-events-none absolute inset-x-1 z-20 hidden rounded-md bg-(--primary)/15 border-2 border-(--primary)/40"
      />
    </div>
  );
});

export const DoctorColumn = memo(function DoctorColumn(
  props: DoctorColumnProps
) {
  const firstHour = props.hours[0] ?? 0;

  const overlapLayout = useMemo(
    () =>
      calculateOverlapLayout(props.allSegments, {
        orderOverrides: props.sessionOverlapOrderByEventId,
        forcedLane:
          props.forcedLaneSelection?.laneIndex !== null &&
          props.forcedLaneSelection?.laneIndex !== undefined
            ? {
                eventId: props.forcedLaneSelection.eventId,
                laneIndex: props.forcedLaneSelection.laneIndex
              }
            : null
      }),
    [
      props.allSegments,
      props.sessionOverlapOrderByEventId,
      props.forcedLaneSelection?.eventId,
      props.forcedLaneSelection?.laneIndex
    ]
  );

  const canCreateInThisColumn = !!(
    props.onTimeSlotClick && props.canCreateInThisColumn
  );

  return (
    <div
      className="relative h-full border-e last:border-e-0"
      style={{ width: `${props.columnWidth}px` }}
    >
      {props.hasNoVisits && (
        <div
          className="pointer-events-none absolute inset-0 z-1"
          style={{
            background: `repeating-linear-gradient(
              -45deg,
              transparent,
              transparent 8px,
              hsl(var(--muted) / 0.3) 8px,
              hsl(var(--muted) / 0.3) 16px
            )`
          }}
        />
      )}
      <div className="relative" style={{ height: `${props.totalHeight}px` }}>
        <TimeSlotGrid
          hours={props.hours}
          firstHour={props.firstHour}
          workingHours={props.workingHours}
          selectedDayIndex={props.selectedDayIndex}
          selectedDayKey={props.selectedDayKey}
          canCreateInThisColumn={canCreateInThisColumn}
          doctorId={props.doctor.id}
          pixelsPerHour={props.pixelsPerHour}
          timeZone={props.timeZone}
          onTimeSlotClick={props.onTimeSlotClick}
          onTimeSlotRangeSelect={props.onTimeSlotRangeSelect}
        />
        {props.visibleSegments.map((segment) => {
          const isBeingResized =
            props.resizingEventId === segment.id && props.dragType === 'resize';
          const isBeingResizedTop =
            props.resizingTopEventId === segment.id &&
            props.dragType === 'resize-top';
          const position = overlapLayout.positions.get(segment.id) ?? {
            column: 0,
            totalColumns: 1
          };
          const style = getOverlappingEventStyle(
            segment,
            firstHour,
            position,
            props.timeZone,
            props.pixelsPerHour
          );

          return (
            <div
              key={segment.segmentKey}
              className="absolute z-5 px-0.5 hover:z-15"
              style={style}
            >
              <DraggableEventBadge
                event={segment.event}
                dragInstanceId={segment.dragInstanceId}
                displayStartDate={segment.startDate}
                displayEndDate={segment.endDate}
                isResizing={isBeingResized}
                resizeDeltaMinutes={
                  isBeingResized ? props.resizeDeltaMinutes : 0
                }
                isResizingTop={isBeingResizedTop}
                resizeTopDeltaMinutes={
                  isBeingResizedTop ? props.resizeTopDeltaMinutes : 0
                }
                showResizeTopHandle={segment.isStartSegment}
                showResizeBottomHandle={segment.isEndSegment}
                disableInternalResizeLayoutPreview
                disableDragDrop={props.disableDragDrop}
                activeEventId={props.activeEvent?.id ?? null}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}, areDoctorColumnPropsEqual);
