import type { RefObject } from 'react';
import type {
  CalendarDoctor,
  CalendarEvent,
  WorkingHours
} from '@/@types/common/big-calendar';
import { CalendarTimeline } from '@/components/common/big-calendar/shared/calendar-timeline';
import { DoctorColumn } from '@/components/common/big-calendar/views/doctor-view/doctor-column';
import { ActiveDropOverlayLayer } from '@/components/common/big-calendar/views/doctor-view/doctor-drop-overlay';
import type {
  CalendarDayWindow,
  CalendarEventRenderSegment
} from '@/utils/common/big-calendar-segments';

const EMPTY_SEGMENTS: CalendarEventRenderSegment[] = [];

interface DoctorViewColumnsGridProps {
  doctors: CalendarDoctor[];
  hours: number[];
  visibleHoursEndExclusive?: number;
  totalRowsHeight: number;
  totalColumnsWidth: number;
  columnWidth: number;
  columnOffsetMultiplier: number;
  pixelsPerHour: number;
  selectedTimeZone: string;
  selectedDayIndex: number;
  selectedDayWindow: CalendarDayWindow | null;
  timelineDays: Date[];
  timeColumnWidth: number;
  workingHours: WorkingHours;
  disableDragDrop?: boolean;
  segmentsByDoctorId: Map<string, CalendarEventRenderSegment[]>;
  stableVisibleSegmentsByDoctorId: Map<string, CalendarEventRenderSegment[]>;
  doctorsWithNoVisits: Set<string>;
  activeEvent: CalendarEvent | null;
  dragType: 'move' | 'resize' | 'resize-top' | null;
  resizingEventId: CalendarEvent['id'] | null;
  resizeDeltaMinutes: number;
  resizingTopEventId: CalendarEvent['id'] | null;
  resizeTopDeltaMinutes: number;
  snappedDeltaMinutesRef: RefObject<number>;
  dragDeltaYRef?: RefObject<number>;
  hasDragConflictRef: RefObject<boolean>;
  dragOverDoctorIdRef: RefObject<string | null>;
  sessionOverlapOrderByEventId?: ReadonlyMap<CalendarEvent['id'], number>;
  activeMoveLaneSelection?: {
    targetDoctorId: string;
    laneIndex: number | null;
  } | null;
  canCreateInDoctorColumn: (doctorId: string) => boolean;
  onTimeSlotClick: (doctorId: string, hour: number, minute: number) => void;
  onTimeSlotRangeSelect?: (
    doctorId: string,
    startMinute: number,
    endMinute: number
  ) => void;
}

export function DoctorViewColumnsGrid(props: DoctorViewColumnsGridProps) {
  const earliestEventHour = props.hours[0] ?? 0;
  const visibleHoursEndExclusive =
    props.visibleHoursEndExclusive ?? props.hours.at(-1)! + 1;

  return (
    <div
      className="relative shrink-0"
      style={{
        width: `${props.totalColumnsWidth}px`,
        height: `${props.totalRowsHeight}px`
      }}
    >
      <CalendarTimeline
        firstVisibleHour={earliestEventHour}
        lastVisibleHour={visibleHoursEndExclusive}
        days={props.timelineDays}
        timeZone={props.selectedTimeZone}
        markerStickyOffsetPx={props.timeColumnWidth}
        lineStickyOffsetPx={props.timeColumnWidth}
      />
      {props.doctors.map((doctor, doctorIndex) => {
        const doctorId = doctor.id;
        const allDoctorSegments =
          props.segmentsByDoctorId.get(doctorId) ?? EMPTY_SEGMENTS;
        const visibleDoctorSegments =
          props.stableVisibleSegmentsByDoctorId.get(doctorId) ?? EMPTY_SEGMENTS;
        const hasNoVisits = props.doctorsWithNoVisits.has(doctorId);
        const canCreateColumn = props.canCreateInDoctorColumn(doctorId);
        const columnOffset =
          doctorIndex * props.columnWidth * props.columnOffsetMultiplier;
        const isResizeTarget =
          props.dragType === 'resize' &&
          props.resizingEventId !== null &&
          visibleDoctorSegments.some(
            (segment) => segment.id === props.resizingEventId
          );
        const columnResizeDeltaMinutes = isResizeTarget
          ? props.resizeDeltaMinutes
          : 0;
        const isResizeTopTarget =
          props.dragType === 'resize-top' &&
          props.resizingTopEventId !== null &&
          visibleDoctorSegments.some(
            (segment) => segment.id === props.resizingTopEventId
          );
        const columnResizeTopDeltaMinutes = isResizeTopTarget
          ? props.resizeTopDeltaMinutes
          : 0;

        return (
          <div
            key={doctorId}
            className="absolute top-0 h-full"
            style={{
              width: `${props.columnWidth}px`,
              transform: `translateX(${columnOffset}px)`
            }}
          >
            <DoctorColumn
              doctor={doctor}
              hours={props.hours}
              firstHour={earliestEventHour}
              totalHeight={props.totalRowsHeight}
              allSegments={allDoctorSegments}
              visibleSegments={visibleDoctorSegments}
              hasNoVisits={hasNoVisits}
              workingHours={props.workingHours}
              selectedDayIndex={props.selectedDayIndex}
              selectedDayKey={props.selectedDayWindow?.dayKey ?? ''}
              columnWidth={props.columnWidth}
              pixelsPerHour={props.pixelsPerHour}
              timeZone={props.selectedTimeZone}
              onTimeSlotClick={props.onTimeSlotClick}
              onTimeSlotRangeSelect={props.onTimeSlotRangeSelect}
              canCreateInThisColumn={canCreateColumn}
              activeEvent={props.activeEvent}
              dragType={props.dragType}
              resizingEventId={props.resizingEventId}
              resizeDeltaMinutes={columnResizeDeltaMinutes}
              resizingTopEventId={props.resizingTopEventId}
              resizeTopDeltaMinutes={columnResizeTopDeltaMinutes}
              disableDragDrop={props.disableDragDrop}
              sessionOverlapOrderByEventId={props.sessionOverlapOrderByEventId}
              forcedLaneSelection={
                props.activeMoveLaneSelection?.targetDoctorId === doctorId &&
                props.activeEvent
                  ? {
                      eventId: props.activeEvent.id,
                      laneIndex: props.activeMoveLaneSelection.laneIndex
                    }
                  : null
              }
            />
          </div>
        );
      })}
      <ActiveDropOverlayLayer
        activeEvent={props.activeEvent}
        dragType={props.dragType}
        doctors={props.doctors}
        columnWidth={props.columnWidth}
        columnOffsetMultiplier={props.columnOffsetMultiplier}
        dragOverDoctorIdRef={props.dragOverDoctorIdRef}
        snappedDeltaMinutesRef={props.snappedDeltaMinutesRef}
        dragDeltaYRef={props.dragDeltaYRef}
        hasDragConflictRef={props.hasDragConflictRef}
        segmentsByDoctorId={props.segmentsByDoctorId}
        sessionOverlapOrderByEventId={props.sessionOverlapOrderByEventId}
        activeMoveLaneSelection={props.activeMoveLaneSelection}
        firstHour={earliestEventHour}
        totalHeight={props.totalRowsHeight}
        selectedDayWindow={props.selectedDayWindow}
        timeZone={props.selectedTimeZone}
      />
    </div>
  );
}
