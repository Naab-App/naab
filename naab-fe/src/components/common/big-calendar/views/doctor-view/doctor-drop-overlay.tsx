import { type RefObject, useReducer, useRef } from 'react';
import type { CalendarEvent } from '@/@types/common/big-calendar';
import { useDndMonitor } from '@dnd-kit/core';
import { useCalendarContext } from '@/components/common/big-calendar/calendar-context';
import { MIN_BADGE_HEIGHT_PX } from '@/components/common/big-calendar/dnd/draggable-event-badge';
import { EventDropIndicator } from '@/components/common/big-calendar/dnd/event-drop-indicator';
import {
  calculateOverlapLayout,
  getOverlappingEventStyle
} from '@/utils/common/big-calendar';
import type {
  CalendarDayWindow,
  CalendarEventRenderSegment
} from '@/utils/common/big-calendar-segments';

const EMPTY_DRAG_SNAPSHOT = {
  snappedDelta: 0,
  hasDragConflict: false,
  dragOverDoctorId: null as string | null
};

const DEFAULT_OVERLAP_POSITION = { column: 0, totalColumns: 1 } as const;

interface ActiveDropOverlayLayerProps {
  activeEvent: CalendarEvent | null;
  dragType: 'move' | 'resize' | 'resize-top' | null;
  doctors: { id: string }[];
  columnWidth: number;
  columnOffsetMultiplier: number;
  dragOverDoctorIdRef: RefObject<string | null>;
  snappedDeltaMinutesRef: RefObject<number>;
  hasDragConflictRef: RefObject<boolean>;
  segmentsByDoctorId: Map<string, CalendarEventRenderSegment[]>;
  sessionOverlapOrderByEventId?: ReadonlyMap<CalendarEvent['id'], number>;
  activeMoveLaneSelection?: {
    targetDoctorId: string;
    laneIndex: number | null;
  } | null;
  firstHour: number;
  totalHeight: number;
  selectedDayWindow: CalendarDayWindow | null;
  timeZone?: string;
}

export function ActiveDropOverlayLayer(props: ActiveDropOverlayLayerProps) {
  const { pixelsPerHour } = useCalendarContext();
  const [, forceRender] = useReducer((x: number) => x + 1, 0);
  const lastRenderedRef = useRef(EMPTY_DRAG_SNAPSHOT);

  const stopDrag = () => {
    lastRenderedRef.current = EMPTY_DRAG_SNAPSHOT;
    forceRender();
  };

  useDndMonitor({
    onDragMove() {
      const nextSnap = props.snappedDeltaMinutesRef.current;
      const nextConflict = props.hasDragConflictRef.current;
      const nextDoctor = props.dragOverDoctorIdRef.current;
      const cur = lastRenderedRef.current;
      if (
        cur.snappedDelta !== nextSnap ||
        cur.hasDragConflict !== nextConflict ||
        cur.dragOverDoctorId !== nextDoctor
      ) {
        forceRender();
      }
    },
    onDragStart: forceRender,
    onDragEnd: stopDrag,
    onDragCancel: stopDrag
  });

  if (!props.activeEvent || props.dragType !== 'move') {
    return null;
  }

  const activeEvent = props.activeEvent;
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

  const doctorSegments = props.segmentsByDoctorId.get(dragOverDoctorId) ?? [];
  const laneSelection = props.activeMoveLaneSelection;
  const overlapLayout = calculateOverlapLayout(doctorSegments, {
    orderOverrides: props.sessionOverlapOrderByEventId,
    forcedLane:
      laneSelection?.targetDoctorId === dragOverDoctorId &&
      laneSelection.laneIndex !== null
        ? { eventId: activeEvent.id, laneIndex: laneSelection.laneIndex }
        : null
  });
  const overlaySegment = doctorSegments.find(
    (segment) => segment.id === activeEvent.id
  );
  if (!overlaySegment) {
    return null;
  }

  const style = getOverlappingEventStyle(
    overlaySegment,
    props.firstHour,
    overlapLayout.positions.get(overlaySegment.id) ?? DEFAULT_OVERLAP_POSITION,
    props.timeZone,
    pixelsPerHour
  );

  const baseTopPx = Number.parseFloat(style.top);
  const baseHeightPx = Number.parseFloat(style.height);
  const previewTopPx =
    baseTopPx + (snappedDeltaMinutes / 60) * pixelsPerHour;
  const previewHeightPx = Math.max(
    MIN_BADGE_HEIGHT_PX,
    Number.isFinite(baseHeightPx) ? baseHeightPx : MIN_BADGE_HEIGHT_PX
  );
  const columnOffset =
    doctorIndex * props.columnWidth * props.columnOffsetMultiplier;

  return (
    <div
      className="pointer-events-none absolute top-0 overflow-hidden"
      style={{
        width: `${props.columnWidth}px`,
        transform: `translateX(${columnOffset}px)`,
        height: `${props.totalHeight}px`
      }}
    >
      <div
        className="absolute z-5 px-0.5"
        style={{
          top: `${previewTopPx}px`,
          height: `${previewHeightPx}px`,
          left: style.left,
          width: style.width
        }}
      >
        <EventDropIndicator variant="flush" hasConflict={hasDragConflict} />
      </div>
    </div>
  );
}
