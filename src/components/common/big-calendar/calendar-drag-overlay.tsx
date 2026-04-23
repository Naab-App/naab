import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { DragOverlay } from '@dnd-kit/core';
import { useCalendarContext } from '@/components/common/big-calendar/calendar-context';
import { MonthEventBadge } from '@/components/common/big-calendar/shared/month-event-badge';
import {
  DRAG_OVERLAY_Z_INDEX,
  MIN_BADGE_HEIGHT_PX
} from '@/constants/common/big-calendar-dnd';

export { DRAG_OVERLAY_Z_INDEX } from '@/constants/common/big-calendar-dnd';

export function CalendarDragOverlay() {
  const { dragOverlay } = useCalendarContext();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const content = (
    <DragOverlay dropAnimation={null} zIndex={DRAG_OVERLAY_Z_INDEX}>
      {dragOverlay ? (
        <div
          className="rounded-md"
          style={{
            width:
              (dragOverlay.previewWidth ?? dragOverlay.baseWidth) > 0
                ? (dragOverlay.previewWidth ?? dragOverlay.baseWidth)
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

  if (!mounted) {
    return content;
  }

  return createPortal(content, document.body);
}
