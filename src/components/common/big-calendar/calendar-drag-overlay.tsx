import { DragOverlay } from '@dnd-kit/core';
import { useCalendarContext } from '@/components/common/big-calendar/calendar-context';
import { MIN_BADGE_HEIGHT_PX } from '@/components/common/big-calendar/dnd/draggable-event-badge';
import { MonthEventBadge } from '@/components/common/big-calendar/shared/month-event-badge';

export const DRAG_OVERLAY_Z_INDEX = 19;

export function CalendarDragOverlay() {
  const { dragOverlay } = useCalendarContext();

  return (
    <DragOverlay dropAnimation={null} zIndex={DRAG_OVERLAY_Z_INDEX}>
      {dragOverlay ? (
        <div
          className="rounded-md"
          style={{
            width:
              (dragOverlay.previewWidth ?? dragOverlay.baseWidth) > 0
                ? dragOverlay.previewWidth ?? dragOverlay.baseWidth
                : undefined,
            height: Math.max(
              dragOverlay.previewHeight ?? dragOverlay.baseHeight,
              MIN_BADGE_HEIGHT_PX
            ),
            minHeight: MIN_BADGE_HEIGHT_PX,
            boxShadow: '0 8px 16px rgba(0, 0, 0, 0.12)'
          }}
        >
          <MonthEventBadge event={dragOverlay.event} />
        </div>
      ) : null}
    </DragOverlay>
  );
}
