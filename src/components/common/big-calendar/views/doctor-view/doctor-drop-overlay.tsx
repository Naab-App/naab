import { type RefObject, useReducer, useRef } from 'react';
import type { CalendarEvent } from '@/@types/common/big-calendar';
import { useDndMonitor } from '@dnd-kit/core';
import { addMinutes, differenceInMinutes, parseISO } from 'date-fns';
import { useCalendarContext } from '@/components/common/big-calendar/calendar-context';
import { EventDropIndicator } from '@/components/common/big-calendar/dnd/event-drop-indicator';
import { getOverlappingEventStyle } from '@/utils/common/big-calendar';
import type { CalendarDayWindow } from '@/utils/common/big-calendar-segments';
import { buildEventRenderSegments } from '@/utils/common/big-calendar-segments';

interface ActiveDropOverlayLayerProps {
  activeEvent: CalendarEvent | null;
  dragType: 'move' | 'resize' | 'resize-top' | null;
  doctors: { id: string }[];
  columnWidth: number;
  columnOffsetMultiplier: number;
  dragOverDoctorIdRef: RefObject<string | null>;
  snappedDeltaMinutesRef: RefObject<number>;
  hasDragConflictRef: RefObject<boolean>;
  firstHour: number;
  totalHeight: number;
  selectedDayWindow: CalendarDayWindow | null;
  timeZone?: string;
}

export function ActiveDropOverlayLayer(props: ActiveDropOverlayLayerProps) {
  const calendar = useCalendarContext();
  const pixelsPerHour = calendar.pixelsPerHour;
  const [, forceRender] = useReducer((x: number) => x + 1, 0);
  const lastRenderedRef = useRef({
    snappedDelta: 0,
    hasDragConflict: false,
    dragOverDoctorId: null as string | null
  });

  useDndMonitor({
    onDragMove() {
      const cur = lastRenderedRef.current;
      const nextSnap = props.snappedDeltaMinutesRef.current;
      const nextConflict = props.hasDragConflictRef.current;
      const nextDoctor = props.dragOverDoctorIdRef.current;
      if (
        cur.snappedDelta !== nextSnap ||
        cur.hasDragConflict !== nextConflict ||
        cur.dragOverDoctorId !== nextDoctor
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
        hasDragConflict: false,
        dragOverDoctorId: null
      };
      forceRender();
    },
    onDragCancel() {
      lastRenderedRef.current = {
        snappedDelta: 0,
        hasDragConflict: false,
        dragOverDoctorId: null
      };
      forceRender();
    }
  });

  if (!props.activeEvent || props.dragType !== 'move') {
    return null;
  }

  const dragOverDoctorId = props.dragOverDoctorIdRef.current;
  const snappedDeltaMinutes = props.snappedDeltaMinutesRef.current;
  const hasDragConflict = props.hasDragConflictRef.current;

  lastRenderedRef.current = {
    snappedDelta: snappedDeltaMinutes,
    hasDragConflict,
    dragOverDoctorId
  };

  if (!dragOverDoctorId) {
    return null;
  }

  const doctorIndex = props.doctors.findIndex((d) => d.id === dragOverDoctorId);
  if (doctorIndex === -1) {
    return null;
  }

  const columnOffset =
    doctorIndex * props.columnWidth * props.columnOffsetMultiplier;

  if (!props.selectedDayWindow) {
    return null;
  }

  const eventStart = parseISO(props.activeEvent.startDate);
  const eventEnd = parseISO(props.activeEvent.endDate);
  const duration = differenceInMinutes(eventEnd, eventStart);
  if (duration <= 0) {
    return null;
  }

  const movedStart = addMinutes(eventStart, snappedDeltaMinutes);
  const movedEnd = addMinutes(movedStart, duration);
  const overlayEvent: CalendarEvent = {
    ...props.activeEvent,
    startDate: movedStart.toISOString(),
    endDate: movedEnd.toISOString()
  };
  const overlaySegment = buildEventRenderSegments(
    [overlayEvent],
    [props.selectedDayWindow],
    props.timeZone
  )[0];
  if (!overlaySegment) {
    return null;
  }

  const style = getOverlappingEventStyle(
    overlaySegment,
    props.firstHour,
    { column: 0, totalColumns: 1 },
    props.timeZone,
    pixelsPerHour
  );

  return (
    <div
      className="pointer-events-none absolute top-0"
      style={{
        width: `${props.columnWidth}px`,
        transform: `translateX(${columnOffset}px)`,
        height: `${props.totalHeight}px`
      }}
    >
      <div
        className="absolute z-5 px-0.5 py-1"
        style={{
          ...style,
          minHeight:
            calendar.draggedOverlayHeight > 0
              ? `${calendar.draggedOverlayHeight}px`
              : undefined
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
}
