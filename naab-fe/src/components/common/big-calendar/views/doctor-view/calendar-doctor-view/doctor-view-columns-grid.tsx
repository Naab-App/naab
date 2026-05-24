import type { RefObject } from 'react';
import type {
  CalendarDoctor,
  CalendarEvent,
  WorkingHours
} from '@/@types/common/big-calendar';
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
  totalRowsHeight: number;
  totalColumnsWidth: number;
  columnWidth: number;
  columnOffsetMultiplier: number;
  pixelsPerHour: number;
  selectedTimeZone: string;
  selectedDayIndex: number;
  selectedDayWindow: CalendarDayWindow | null;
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
  const firstHour = props.hours[0] ?? 0;
  const columnStride = props.columnWidth * props.columnOffsetMultiplier;
  const resizeDeltaFor = (
    mode: 'resize' | 'resize-top',
    eventId: CalendarEvent['id'] | null,
    deltaMinutes: number,
    visibleSegments: CalendarEventRenderSegment[]
  ) =>
    props.dragType === mode &&
    eventId !== null &&
    visibleSegments.some((segment) => segment.id === eventId)
      ? deltaMinutes
      : 0;

  return (
    <div
      className="relative shrink-0 overflow-hidden"
      style={{
        width: `${props.totalColumnsWidth}px`,
        height: `${props.totalRowsHeight}px`
      }}
    >
      {props.doctors.map((doctor, doctorIndex) => {
        const doctorId = doctor.id;
        const visibleSegments =
          props.stableVisibleSegmentsByDoctorId.get(doctorId) ?? EMPTY_SEGMENTS;
        const laneSelection = props.activeMoveLaneSelection;

        return (
          <div
            key={doctorId}
            className="absolute top-0 h-full"
            style={{
              width: `${props.columnWidth}px`,
              transform: `translateX(${doctorIndex * columnStride}px)`
            }}
          >
            <DoctorColumn
              doctor={doctor}
              hours={props.hours}
              firstHour={firstHour}
              totalHeight={props.totalRowsHeight}
              allSegments={
                props.segmentsByDoctorId.get(doctorId) ?? EMPTY_SEGMENTS
              }
              visibleSegments={visibleSegments}
              hasNoVisits={props.doctorsWithNoVisits.has(doctorId)}
              workingHours={props.workingHours}
              selectedDayIndex={props.selectedDayIndex}
              selectedDayKey={props.selectedDayWindow?.dayKey ?? ''}
              columnWidth={props.columnWidth}
              pixelsPerHour={props.pixelsPerHour}
              timeZone={props.selectedTimeZone}
              onTimeSlotClick={props.onTimeSlotClick}
              onTimeSlotRangeSelect={props.onTimeSlotRangeSelect}
              canCreateInThisColumn={props.canCreateInDoctorColumn(doctorId)}
              activeEvent={props.activeEvent}
              dragType={props.dragType}
              resizingEventId={props.resizingEventId}
              resizeDeltaMinutes={resizeDeltaFor(
                'resize',
                props.resizingEventId,
                props.resizeDeltaMinutes,
                visibleSegments
              )}
              resizingTopEventId={props.resizingTopEventId}
              resizeTopDeltaMinutes={resizeDeltaFor(
                'resize-top',
                props.resizingTopEventId,
                props.resizeTopDeltaMinutes,
                visibleSegments
              )}
              disableDragDrop={props.disableDragDrop}
              sessionOverlapOrderByEventId={props.sessionOverlapOrderByEventId}
              forcedLaneSelection={
                props.activeEvent && laneSelection?.targetDoctorId === doctorId
                  ? {
                      eventId: props.activeEvent.id,
                      laneIndex: laneSelection.laneIndex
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
        hasDragConflictRef={props.hasDragConflictRef}
        segmentsByDoctorId={props.segmentsByDoctorId}
        sessionOverlapOrderByEventId={props.sessionOverlapOrderByEventId}
        activeMoveLaneSelection={props.activeMoveLaneSelection}
        firstHour={firstHour}
        totalHeight={props.totalRowsHeight}
        selectedDayWindow={props.selectedDayWindow}
        timeZone={props.selectedTimeZone}
      />
    </div>
  );
}
