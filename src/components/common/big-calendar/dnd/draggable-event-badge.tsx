import type { CSSProperties } from 'react';
import { memo, useCallback, useEffect, useRef } from 'react';
import type { CalendarEvent } from '@/@types/common/big-calendar';
import { useDraggable } from '@dnd-kit/core';
import { useCalendarContext } from '@/components/common/big-calendar/calendar-context';
import { EventContextMenu } from '@/components/common/big-calendar/shared/event-context-menu';
import { MonthEventBadge } from '@/components/common/big-calendar/shared/month-event-badge';
import { cn } from '@/utils/common/cn';

const DRAG_ACTIVATION_DELAY = 200;
const SCROLL_ACTIVATION_THRESHOLD = 8;

export const MIN_BADGE_HEIGHT_PX = 22;
const MAX_RESIZE_HANDLE_HEIGHT_PX = 12;
const MIN_RESIZE_HANDLE_HEIGHT_PX = 4;
const MIN_DRAG_CENTER_ZONE_HEIGHT_PX = 12;

function parsePixelLength(value: string | number | undefined): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (typeof value !== 'string') {
    return null;
  }

  const normalized = value.trim();
  if (!normalized.endsWith('px')) {
    return null;
  }

  const parsed = Number.parseFloat(normalized);

  return Number.isFinite(parsed) ? parsed : null;
}

function addPixelDeltaToLength(
  baseValue: CSSProperties['height'] | CSSProperties['marginTop'] | undefined,
  deltaPx: number,
  fallbackValue: string
): CSSProperties['height'] | CSSProperties['marginTop'] {
  if (typeof baseValue === 'number' && Number.isFinite(baseValue)) {
    return baseValue + deltaPx;
  }

  if (typeof baseValue === 'string' && baseValue.trim().length > 0) {
    const parsedPx = parsePixelLength(baseValue);
    if (parsedPx !== null) {
      return `${parsedPx + deltaPx}px`;
    }

    if (deltaPx === 0) {
      return baseValue;
    }

    return `calc(${baseValue} + ${deltaPx}px)`;
  }

  return fallbackValue;
}

interface DraggableEventBadgeProps {
  event: CalendarEvent;
  dragInstanceId?: string;
  style?: CSSProperties;
  isResizing?: boolean;
  resizeDeltaMinutes?: number;
  isResizingTop?: boolean;
  resizeTopDeltaMinutes?: number;
  disableDragDrop?: boolean;
  activeEventId?: CalendarEvent['id'] | null;
  showResizeTopHandle?: boolean;
  showResizeBottomHandle?: boolean;
  disableInternalResizeLayoutPreview?: boolean;
}

function areDraggableEventBadgePropsEqual(
  previous: DraggableEventBadgeProps,
  next: DraggableEventBadgeProps
) {
  return (
    previous.event === next.event &&
    previous.style === next.style &&
    Boolean(previous.isResizing) === Boolean(next.isResizing) &&
    (previous.resizeDeltaMinutes ?? 0) === (next.resizeDeltaMinutes ?? 0) &&
    Boolean(previous.isResizingTop) === Boolean(next.isResizingTop) &&
    (previous.resizeTopDeltaMinutes ?? 0) ===
      (next.resizeTopDeltaMinutes ?? 0) &&
    Boolean(previous.disableDragDrop) === Boolean(next.disableDragDrop) &&
    (previous.activeEventId ?? null) === (next.activeEventId ?? null) &&
    (previous.dragInstanceId ?? '') === (next.dragInstanceId ?? '') &&
    Boolean(previous.showResizeTopHandle) ===
      Boolean(next.showResizeTopHandle) &&
    Boolean(previous.showResizeBottomHandle) ===
      Boolean(next.showResizeBottomHandle) &&
    Boolean(previous.disableInternalResizeLayoutPreview) ===
      Boolean(next.disableInternalResizeLayoutPreview)
  );
}

const StableMonthEventBadge = memo(function StableMonthEventBadge(props: {
  event: CalendarEvent;
  showPersonBadge: boolean;
  showDragHoverIndicator: boolean;
  showFocusRing: boolean;
  previewResizeDeltaMinutes: number | undefined;
  previewResizeTopDeltaMinutes: number | undefined;
}) {
  return (
    <MonthEventBadge
      event={props.event}
      showPersonBadge={props.showPersonBadge}
      showDragHoverIndicator={props.showDragHoverIndicator}
      showFocusRing={props.showFocusRing}
      previewResizeDeltaMinutes={props.previewResizeDeltaMinutes}
      previewResizeTopDeltaMinutes={props.previewResizeTopDeltaMinutes}
    />
  );
});

export const DraggableEventBadge = memo(function DraggableEventBadge(
  props: DraggableEventBadgeProps
) {
  const nodeRef = useRef<HTMLDivElement>(null);
  const lastIdleHeightRef = useRef<number | null>(null);
  const disableDragDrop = props.disableDragDrop ?? false;
  const isReadOnly = props.event.isReadOnly ?? false;
  const canDrag = !disableDragDrop && !isReadOnly;
  const dragInstanceId = props.dragInstanceId ?? String(props.event.id);
  const showResizeTopHandle = props.showResizeTopHandle ?? true;
  const showResizeBottomHandle = props.showResizeBottomHandle ?? true;
  const disableInternalResizeLayoutPreview =
    props.disableInternalResizeLayoutPreview ?? false;

  const touchStateRef = useRef<{
    startX: number;
    startY: number;
    startTime: number;
    isScrolling: boolean;
    lastX: number;
    lastY: number;
  } | null>(null);

  const {
    attributes: moveAttributes,
    listeners: moveListeners,
    setNodeRef: setMoveNodeRef,
    isDragging: isMoveDragging
  } = useDraggable({
    id: `event-move-${dragInstanceId}`,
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
    id: `event-resize-${dragInstanceId}`,
    disabled: disableDragDrop || isReadOnly,
    data: {
      event: props.event,
      type: 'resize'
    }
  });

  const {
    attributes: resizeTopAttributes,
    listeners: resizeTopListeners,
    setNodeRef: setResizeTopNodeRef,
    isDragging: isResizeTopDragging
  } = useDraggable({
    id: `event-resize-top-${dragInstanceId}`,
    disabled: disableDragDrop || isReadOnly,
    data: {
      event: props.event,
      type: 'resize-top'
    }
  });

  const findScrollableParent = useCallback(
    (element: HTMLElement | null): HTMLElement | null => {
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
    },
    []
  );

  const handleTouchStart = useCallback(
    (e: React.TouchEvent) => {
      if (!canDrag) return;
      const touch = e.touches[0];
      if (!touch) return;

      touchStateRef.current = {
        startX: touch.clientX,
        startY: touch.clientY,
        startTime: Date.now(),
        isScrolling: false,
        lastX: touch.clientX,
        lastY: touch.clientY
      };
    },
    [canDrag]
  );

  const handleTouchMove = useCallback(
    (e: React.TouchEvent) => {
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
        const scrollDeltaX = state.lastX - touch.clientX;
        const scrollDeltaY = state.lastY - touch.clientY;
        state.lastX = touch.clientX;
        state.lastY = touch.clientY;

        const scrollable = findScrollableParent(nodeRef.current);
        if (scrollable) {
          if (scrollDeltaX !== 0) {
            scrollable.scrollLeft += scrollDeltaX;
          }
          if (scrollDeltaY !== 0) {
            scrollable.scrollTop += scrollDeltaY;
          }
        }
      }
    },
    [canDrag, findScrollableParent]
  );

  const handleTouchEnd = useCallback(() => {
    touchStateRef.current = null;
  }, []);

  useEffect(() => {
    if (isMoveDragging) {
      touchStateRef.current = null;
    }
  }, [isMoveDragging]);

  const { pixelsPerHour, view } = useCalendarContext();
  const isMoving = (props.activeEventId ?? null) === props.event.id;
  const isBeingResized = props.isResizing || isResizeDragging;
  const isBeingResizedTop = props.isResizingTop || isResizeTopDragging;
  const resizeHeightDelta = isBeingResized
    ? ((props.resizeDeltaMinutes ?? 0) / 60) * pixelsPerHour
    : 0;
  const resizeTopHeightDelta = isBeingResizedTop
    ? ((props.resizeTopDeltaMinutes ?? 0) / 60) * pixelsPerHour
    : 0;
  const shouldPreviewResizeLayout =
    !disableInternalResizeLayoutPreview &&
    (isBeingResized || isBeingResizedTop);

  useEffect(() => {
    if (isBeingResized || isBeingResizedTop) return;
    const currentHeight =
      nodeRef.current?.getBoundingClientRect().height ?? null;
    if (!currentHeight || currentHeight <= 0) return;
    lastIdleHeightRef.current = currentHeight;
  }, [isBeingResized, isBeingResizedTop, props.style]);

  const requestedHeightDeltaPx = resizeHeightDelta - resizeTopHeightDelta;
  const requestedTopShiftPx = isBeingResizedTop ? resizeTopHeightDelta : 0;
  const resolvedMinHeightPx = Math.max(
    MIN_BADGE_HEIGHT_PX,
    parsePixelLength(props.style?.minHeight) ?? MIN_BADGE_HEIGHT_PX
  );
  const style: CSSProperties = {
    ...props.style,
    minHeight: `${resolvedMinHeightPx}px`
  };

  if (shouldPreviewResizeLayout) {
    const baseHeightPx =
      parsePixelLength(props.style?.height) ?? lastIdleHeightRef.current;

    if (baseHeightPx !== null) {
      const unclampedHeightPx = baseHeightPx + requestedHeightDeltaPx;
      const nextHeightPx = Math.max(resolvedMinHeightPx, unclampedHeightPx);
      const heightClampCompensationPx = nextHeightPx - unclampedHeightPx;
      const appliedTopShiftPx = requestedTopShiftPx - heightClampCompensationPx;

      style.height = `${nextHeightPx}px`;
      style.marginTop = addPixelDeltaToLength(
        props.style?.marginTop,
        appliedTopShiftPx,
        `${appliedTopShiftPx}px`
      );
    } else {
      style.height = addPixelDeltaToLength(
        props.style?.height,
        requestedHeightDeltaPx,
        `calc(100% + ${requestedHeightDeltaPx}px)`
      );

      if (isBeingResizedTop) {
        style.marginTop = addPixelDeltaToLength(
          props.style?.marginTop,
          requestedTopShiftPx,
          `${requestedTopShiftPx}px`
        );
      }
    }
  }

  const combinedRef = (node: HTMLDivElement | null) => {
    (nodeRef as React.MutableRefObject<HTMLDivElement | null>).current = node;
    setMoveNodeRef(node);
  };

  const previewResizeDeltaMinutes = isBeingResized
    ? props.resizeDeltaMinutes
    : undefined;
  const previewResizeTopDeltaMinutes = isBeingResizedTop
    ? props.resizeTopDeltaMinutes
    : undefined;

  const resizeHandleHeight = `clamp(${MIN_RESIZE_HANDLE_HEIGHT_PX}px, calc((100% - ${MIN_DRAG_CENTER_ZONE_HEIGHT_PX}px) / 2), ${MAX_RESIZE_HANDLE_HEIGHT_PX}px)`;

  return (
    <div
      ref={combinedRef}
      className={cn(
        'group group/badge relative h-full min-h-0',
        canDrag && 'touch-none'
      )}
      style={{
        ...style,
        visibility: isMoving ? 'hidden' : 'visible',
        opacity: isMoving ? 0 : 1
      }}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
    >
      {canDrag && showResizeTopHandle && (
        <div
          ref={setResizeTopNodeRef}
          className="pointer-events-none group-hover:pointer-events-auto absolute inset-x-0 top-0 z-10 cursor-row-resize touch-none outline-none focus:outline-none focus-visible:outline-none focus-visible:ring-0"
          style={{ height: resizeHandleHeight }}
          {...resizeTopListeners}
          {...resizeTopAttributes}
        />
      )}
      <div
        className={cn(
          'h-full min-h-0 outline-none focus:outline-none focus-visible:outline-none focus-visible:ring-0',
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
        <StableMonthEventBadge
          event={props.event}
          showPersonBadge={view !== 'doctor'}
          showDragHoverIndicator={false}
          showFocusRing={false}
          previewResizeDeltaMinutes={previewResizeDeltaMinutes}
          previewResizeTopDeltaMinutes={previewResizeTopDeltaMinutes}
        />
      </div>
      {canDrag && showResizeBottomHandle && (
        <EventContextMenu
          event={props.event}
          isDragging={!!props.activeEventId}
        >
          <div
            ref={setResizeNodeRef}
            className="pointer-events-none group-hover:pointer-events-auto absolute inset-x-0 bottom-0 z-10 cursor-row-resize touch-none outline-none focus:outline-none focus-visible:outline-none focus-visible:ring-0"
            style={{ height: resizeHandleHeight }}
            {...resizeListeners}
            {...resizeAttributes}
          />
        </EventContextMenu>
      )}
    </div>
  );
}, areDraggableEventBadgePropsEqual);
