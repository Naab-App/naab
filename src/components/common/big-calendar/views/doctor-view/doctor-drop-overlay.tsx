import { type RefObject, useReducer, useRef } from 'react';
import type { CalendarEvent } from '@/@types/common/big-calendar';
import { useDndMonitor } from '@dnd-kit/core';
import { useCalendarContext } from '@/components/common/big-calendar/calendar-context';
import { EventDropIndicator } from '@/components/common/big-calendar/dnd/event-drop-indicator';
import { MIN_BADGE_HEIGHT_PX } from '@/components/common/big-calendar/dnd/draggable-event-badge';
import {
  calculateOverlapLayout,
  getOverlappingEventStyle
} from '@/utils/common/big-calendar';
import type {
  CalendarDayWindow,
  CalendarEventRenderSegment
} from '@/utils/common/big-calendar-segments';

interface ActiveDropOverlayLayerProps {
  activeEvent: CalendarEvent | null;
  dragType: 'move' | 'resize' | 'resize-top' | null;
  doctors: { id: string }[];
  columnWidth: number;
  columnOffsetMultiplier: number;
  dragOverDoctorIdRef: RefObject<string | null>;
  snappedDeltaMinutesRef: RefObject<number>;
  dragDeltaYRef?: RefObject<number>;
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
  const calendar = useCalendarContext();
  const pixelsPerHour = calendar.pixelsPerHour;
  const [, forceRender] = useReducer((x: number) => x + 1, 0);
  const lastRenderedRef = useRef({
    snappedDelta: 0,
    dragDeltaY: 0,
    hasDragConflict: false,
    dragOverDoctorId: null as string | null
  });

  useDndMonitor({
    onDragMove() {
      const cur = lastRenderedRef.current;
      const nextSnap = props.snappedDeltaMinutesRef.current;
      const nextDeltaY = props.dragDeltaYRef?.current ?? 0;
      const nextConflict = props.hasDragConflictRef.current;
      const nextDoctor = props.dragOverDoctorIdRef.current;
      if (
        cur.snappedDelta !== nextSnap ||
        cur.dragDeltaY !== nextDeltaY ||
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
        dragDeltaY: 0,
        hasDragConflict: false,
        dragOverDoctorId: null
      };
      forceRender();
    },
    onDragCancel() {
      lastRenderedRef.current = {
        snappedDelta: 0,
        dragDeltaY: 0,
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
  const dragDeltaY = props.dragDeltaYRef?.current ?? 0;
  const hasDragConflict = props.hasDragConflictRef.current;

  lastRenderedRef.current = {
    snappedDelta: snappedDeltaMinutes,
    dragDeltaY,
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

  const doctorSegments = props.segmentsByDoctorId.get(dragOverDoctorId) ?? [];
  const overlapLayout = calculateOverlapLayout(doctorSegments, {
    orderOverrides: props.sessionOverlapOrderByEventId,
    forcedLane:
      props.activeMoveLaneSelection?.targetDoctorId === dragOverDoctorId &&
      props.activeMoveLaneSelection.laneIndex !== null &&
      props.activeEvent
        ? {
            eventId: props.activeEvent.id,
            laneIndex: props.activeMoveLaneSelection.laneIndex
          }
        : null
  });
  const overlaySegment = doctorSegments.find(
    (segment) => segment.id === props.activeEvent?.id
  );
  if (!overlaySegment) {
    return null;
  }

  const style = getOverlappingEventStyle(
    overlaySegment,
    props.firstHour,
    overlapLayout.positions.get(overlaySegment.id) ?? {
      column: 0,
      totalColumns: 1
    },
    props.timeZone,
    pixelsPerHour
  );

  const baseTopPx = Number.parseFloat(style.top);
  const baseHeightPx = Number.parseFloat(style.height);
  const snappedPixelY = (snappedDeltaMinutes / 60) * pixelsPerHour;
  const previewTopPx = baseTopPx + (dragDeltaY - snappedPixelY);
  const previewHeightPx = Math.max(
    MIN_BADGE_HEIGHT_PX,
    Number.isFinite(baseHeightPx) ? baseHeightPx : MIN_BADGE_HEIGHT_PX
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
        className="absolute z-5 px-0.5"
        style={{
          top: `${previewTopPx}px`,
          height: `${previewHeightPx}px`,
          left: style.left,
          width: style.width
        }}
      >
        <EventDropIndicator
          variant="flush"
          snappedOffsetY={0}
          dayOffset={0}
          hasConflict={hasDragConflict}
        />
      </div>
    </div>
  );
}
