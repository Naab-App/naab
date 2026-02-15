import type { CSSProperties } from 'react';
import { useRef } from 'react';
import type { CalendarEvent } from '@/@types/common/big-calendar';
import { useDraggable } from '@dnd-kit/core';
import { useCalendarContext } from '@/components/common/big-calendar/calendar-context';
import { EventContextMenu } from '@/components/common/big-calendar/shared/event-context-menu';
import { MonthEventBadge } from '@/components/common/big-calendar/shared/month-event-badge';
import { PIXELS_PER_HOUR } from '@/utils/common/big-calendar';
import { cn } from '@/utils/common/cn';

interface DraggableEventBadgeProps {
  event: CalendarEvent;
  style?: CSSProperties;
  isResizing?: boolean;
  resizeDeltaMinutes?: number;
}

export function DraggableEventBadge(props: DraggableEventBadgeProps) {
  const nodeRef = useRef<HTMLDivElement>(null);
  const calendar = useCalendarContext();
  const disableDragDrop = calendar.disableDragDrop;
  const isReadOnly = props.event.isReadOnly ?? false;

  const {
    attributes: moveAttributes,
    listeners: moveListeners,
    setNodeRef: setMoveNodeRef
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
    <div
      ref={combinedRef}
      className="group group/badge relative h-full touch-none"
      style={{
        ...style,
        visibility: isMoving ? 'hidden' : 'visible'
      }}
    >
      <div
        className={cn(
          'h-full touch-none',
          disableDragDrop || isReadOnly
            ? isReadOnly
              ? 'cursor-default'
              : 'cursor-pointer'
            : 'cursor-grab active:cursor-grabbing',
          isMoving && 'cursor-grabbing'
        )}
        {...moveListeners}
        {...moveAttributes}
      >
        <MonthEventBadge
          event={props.event}
          previewResizeDeltaMinutes={
            isBeingResized ? props.resizeDeltaMinutes : undefined
          }
        />
      </div>
      {!disableDragDrop && !isReadOnly && (
        <EventContextMenu event={props.event}>
          <div
            ref={setResizeNodeRef}
            className="pointer-events-none group-hover:pointer-events-auto absolute inset-x-0 bottom-0 z-10 h-6 cursor-s-resize opacity-0 group-hover:opacity-100 sm:h-3 touch-none after:absolute after:inset-x-0 after:bottom-0.5 after:mx-auto after:h-1 after:w-8 after:rounded-full after:bg-current after:opacity-30"
            {...resizeListeners}
            {...resizeAttributes}
          />
        </EventContextMenu>
      )}
    </div>
  );
}
