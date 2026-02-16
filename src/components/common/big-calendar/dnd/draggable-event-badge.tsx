import type { CSSProperties } from 'react';
import { memo, useCallback, useEffect, useRef } from 'react';
import type { CalendarEvent } from '@/@types/common/big-calendar';
import { useDraggable } from '@dnd-kit/core';
import { motion } from 'motion/react';
import { useCalendarContext } from '@/components/common/big-calendar/calendar-context';
import { EventContextMenu } from '@/components/common/big-calendar/shared/event-context-menu';
import { MonthEventBadge } from '@/components/common/big-calendar/shared/month-event-badge';
import { PIXELS_PER_HOUR } from '@/utils/common/big-calendar';
import { cn } from '@/utils/common/cn';

const DRAG_ACTIVATION_DELAY = 200;
const SCROLL_ACTIVATION_THRESHOLD = 8;

interface DraggableEventBadgeProps {
  event: CalendarEvent;
  style?: CSSProperties;
  isResizing?: boolean;
  resizeDeltaMinutes?: number;
}

function areDraggableEventBadgePropsEqual(
  previous: DraggableEventBadgeProps,
  next: DraggableEventBadgeProps
) {
  return (
    previous.event === next.event &&
    previous.style === next.style &&
    Boolean(previous.isResizing) === Boolean(next.isResizing) &&
    (previous.resizeDeltaMinutes ?? 0) === (next.resizeDeltaMinutes ?? 0)
  );
}

export const DraggableEventBadge = memo(function DraggableEventBadge(
  props: DraggableEventBadgeProps
) {
  const nodeRef = useRef<HTMLDivElement>(null);
  const calendar = useCalendarContext();
  const disableDragDrop = calendar.disableDragDrop;
  const isReadOnly = props.event.isReadOnly ?? false;
  const canDrag = !disableDragDrop && !isReadOnly;

  const touchStateRef = useRef<{
    startX: number;
    startY: number;
    startTime: number;
    isScrolling: boolean;
    lastY: number;
  } | null>(null);

  const {
    attributes: moveAttributes,
    listeners: moveListeners,
    setNodeRef: setMoveNodeRef,
    isDragging: isMoveDragging
  } = useDraggable({
    id: `event-move-${props.event.id}`,
    disabled: disableDragDrop || isReadOnly,
    data: {
      event: props.event,
      type: 'move',
      getHeight: () => nodeRef.current?.offsetHeight ?? 0
    }
  });

  const {
    attributes: resizeAttributes,
    listeners: resizeListeners,
    setNodeRef: setResizeNodeRef,
    isDragging: isResizeDragging
  } = useDraggable({
    id: `event-resize-${props.event.id}`,
    disabled: disableDragDrop || isReadOnly,
    data: {
      event: props.event,
      type: 'resize'
    }
  });

  const findScrollableParent = useCallback((element: HTMLElement | null): HTMLElement | null => {
    let current = element;
    while (current) {
      const style = window.getComputedStyle(current);
      const overflowY = style.overflowY;
      if (
        (overflowY === 'auto' || overflowY === 'scroll') &&
        current.scrollHeight > current.clientHeight
      ) {
        return current;
      }

      if (
        current.hasAttribute('data-slot') &&
        current.getAttribute('data-slot') === 'scroll-area-viewport'
      ) {
        return current;
      }

      current = current.parentElement;
    }

    return null;
  }, []);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (!canDrag) return;
    const touch = e.touches[0];
    if (!touch) return;

    touchStateRef.current = {
      startX: touch.clientX,
      startY: touch.clientY,
      startTime: Date.now(),
      isScrolling: false,
      lastY: touch.clientY
    };
  }, [canDrag]);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    const state = touchStateRef.current;
    if (!state || !canDrag) return;

    const touch = e.touches[0];
    if (!touch) return;

    const deltaX = touch.clientX - state.startX;
    const deltaY = touch.clientY - state.startY;
    const elapsed = Date.now() - state.startTime;

    if (!state.isScrolling && elapsed < DRAG_ACTIVATION_DELAY) {
      const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
      if (distance > SCROLL_ACTIVATION_THRESHOLD) {
        state.isScrolling = true;
      }
    }

    if (state.isScrolling) {
      const scrollDelta = state.lastY - touch.clientY;
      state.lastY = touch.clientY;

      const scrollable = findScrollableParent(nodeRef.current);
      if (scrollable) {
        scrollable.scrollTop += scrollDelta;
      }
    }
  }, [canDrag, findScrollableParent]);

  const handleTouchEnd = useCallback(() => {
    touchStateRef.current = null;
  }, []);

  useEffect(() => {
    if (isMoveDragging) {
      touchStateRef.current = null;
    }
  }, [isMoveDragging]);

  const isMoving = calendar.activeEventId === props.event.id;
  const isBeingResized = props.isResizing || isResizeDragging;
  const resizeHeightDelta = isBeingResized
    ? ((props.resizeDeltaMinutes ?? 0) / 60) * PIXELS_PER_HOUR
    : 0;

  const style: CSSProperties = {
    ...props.style,
    height: isBeingResized ? `calc(100% + ${resizeHeightDelta}px)` : undefined
  };

  const combinedRef = (node: HTMLDivElement | null) => {
    (nodeRef as React.MutableRefObject<HTMLDivElement | null>).current = node;
    setMoveNodeRef(node);
  };

  return (
    <motion.div
      ref={combinedRef}
      className={cn(
        'group group/badge relative h-full',
        canDrag && 'touch-none'
      )}
      style={{
        ...style,
        visibility: isMoving ? 'hidden' : 'visible'
      }}
      initial={false}
      animate={{
        scale: isMoveDragging ? 1.02 : 1,
        opacity: isMoving ? 0 : 1,
        boxShadow: isMoveDragging
          ? '0 8px 20px -4px rgba(0, 0, 0, 0.15)'
          : '0 0 0 0 rgba(0, 0, 0, 0)'
      }}
      transition={{
        type: 'spring',
        stiffness: 400,
        damping: 25,
        mass: 0.8
      }}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
    >
      <motion.div
        className={cn(
          'h-full',
          disableDragDrop || isReadOnly
            ? isReadOnly
              ? 'cursor-default'
              : 'cursor-pointer'
            : 'cursor-grab active:cursor-grabbing',
          isMoving && 'cursor-grabbing'
        )}
        whileHover={canDrag ? { scale: 1.01 } : undefined}
        whileTap={canDrag ? { scale: 1.01 } : undefined}
        transition={{
          type: 'spring',
          stiffness: 500,
          damping: 30
        }}
        {...moveListeners}
        {...moveAttributes}
      >
        <MonthEventBadge
          event={props.event}
          previewResizeDeltaMinutes={
            isBeingResized ? props.resizeDeltaMinutes : undefined
          }
        />
      </motion.div>
      {canDrag && (
        <EventContextMenu event={props.event}>
          <motion.div
            ref={setResizeNodeRef}
            className="pointer-events-none group-hover:pointer-events-auto absolute inset-x-0 bottom-0 z-10 h-6 cursor-s-resize sm:h-3 touch-none after:absolute after:inset-x-0 after:bottom-0.5 after:mx-auto after:h-1 after:w-8 after:rounded-full after:bg-current after:opacity-30"
            initial={{ opacity: 0 }}
            whileHover={{ opacity: 1, scale: 1.1 }}
            animate={{ opacity: isResizeDragging ? 1 : 0 }}
            transition={{ duration: 0.15 }}
            {...resizeListeners}
            {...resizeAttributes}
          />
        </EventContextMenu>
      )}
    </motion.div>
  );
}, areDraggableEventBadgePropsEqual);
