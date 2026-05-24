import { DragOverlay } from '@dnd-kit/core';
import { motion } from 'motion/react';
import { useCalendarContext } from '@/components/common/big-calendar/calendar-context';
import { MonthEventBadge } from '@/components/common/big-calendar/shared/month-event-badge';
import {
  CALENDAR_TOUCH_HOLD_MOTION_TRANSITION,
  CALENDAR_TOUCH_HOLD_ROTATE_DEG,
  DRAG_OVERLAY_Z_INDEX,
  MIN_BADGE_HEIGHT_PX
} from '@/constants/common/big-calendar-dnd';
import { useTouchScreen } from '@/hooks/common/touch-screen';

export function CalendarDragOverlay() {
  const calendar = useCalendarContext();
  const touchScreen = useTouchScreen();
  const overlay = calendar.dragOverlay;
  const width = overlay?.previewWidth ?? overlay?.baseWidth ?? 0;
  const height = Math.max(
    overlay?.previewHeight ?? overlay?.baseHeight ?? 0,
    MIN_BADGE_HEIGHT_PX
  );
  const rotate = touchScreen.hasTouchCapability
    ? CALENDAR_TOUCH_HOLD_ROTATE_DEG
    : 0;

  return (
    <DragOverlay dropAnimation={null} zIndex={DRAG_OVERLAY_Z_INDEX}>
      {overlay ? (
        <motion.div
          className="origin-center rounded-md"
          style={{
            width: width > 0 ? width : undefined,
            height
          }}
          initial={{ rotate: 0 }}
          animate={{ rotate }}
          transition={CALENDAR_TOUCH_HOLD_MOTION_TRANSITION}
        >
          <MonthEventBadge event={overlay.event} />
        </motion.div>
      ) : null}
    </DragOverlay>
  );
}
