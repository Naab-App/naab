import type { CSSProperties, MouseEvent, TouchEvent } from 'react';
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import type { CalendarEvent } from '@/@types/common/big-calendar';
import { useDraggable } from '@dnd-kit/core';
import { useTranslation } from 'react-i18next';
import { useCalendarContext } from '@/components/common/big-calendar/calendar-context';
import {
  addPixelDeltaToLength,
  parsePixelLength
} from '@/components/common/big-calendar/dnd/draggable-event-badge/pixel-utils';
import { useTouchScrollPassthrough } from '@/components/common/big-calendar/dnd/draggable-event-badge/use-touch-scroll-passthrough';
import { EventContextMenu } from '@/components/common/big-calendar/shared/event-context-menu';
import {
  EventHoverActions,
  hasCalendarEventQuickActions
} from '@/components/common/big-calendar/shared/event-hover-actions';
import { MonthEventBadge } from '@/components/common/big-calendar/shared/month-event-badge';
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle
} from '@/components/ui/drawer';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import { useTouchScreen } from '@/hooks/common/touch-screen';
import { MIN_BADGE_HEIGHT_PX } from '@/constants/common/big-calendar-dnd';
import { cn } from '@/utils/common/cn';

const DOUBLE_TAP_INTERVAL_MS = 320;
const DOUBLE_TAP_MAX_DISTANCE_PX = 32;
const MOVE_CANCEL_DOUBLE_TAP_PX = 14;

export { MIN_BADGE_HEIGHT_PX } from '@/constants/common/big-calendar-dnd';
const MAX_RESIZE_HANDLE_HEIGHT_PX = 12;
const MIN_RESIZE_HANDLE_HEIGHT_PX = 4;
const MIN_DRAG_CENTER_ZONE_HEIGHT_PX = 12;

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
  enableHoverState: boolean;
  showDragHoverIndicator: boolean;
  showFocusRing: boolean;
  previewResizeDeltaMinutes: number | undefined;
  previewResizeTopDeltaMinutes: number | undefined;
}) {
  return (
    <MonthEventBadge
      event={props.event}
      showPersonBadge={props.showPersonBadge}
      enableHoverState={props.enableHoverState}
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
    data: { event: props.event, type: 'resize' }
  });

  const {
    attributes: resizeTopAttributes,
    listeners: resizeTopListeners,
    setNodeRef: setResizeTopNodeRef,
    isDragging: isResizeTopDragging
  } = useDraggable({
    id: `event-resize-top-${dragInstanceId}`,
    disabled: disableDragDrop || isReadOnly,
    data: { event: props.event, type: 'resize-top' }
  });

  const touchHandlers = useTouchScrollPassthrough(
    nodeRef,
    canDrag,
    isMoveDragging
  );
  const touchScreen = useTouchScreen();
  const calendar = useCalendarContext();
  const { isMobile } = useBreakpoint();
  const { t } = useTranslation();
  const [mobileActionsOpen, setMobileActionsOpen] = useState(false);
  const lastTapRef = useRef<{ t: number; x: number; y: number } | null>(null);
  const touchGestureRef = useRef<{
    startX: number;
    startY: number;
    moved: boolean;
  } | null>(null);

  const quickActionsEnabled =
    isMobile && hasCalendarEventQuickActions(props.event, calendar);

  const closeMobileActions = useCallback(() => {
    setMobileActionsOpen(false);
  }, []);

  useEffect(() => {
    if (!isMobile) {
      setMobileActionsOpen(false);
    }
  }, [isMobile]);

  const handleMobileDoubleClick = useCallback(
    (e: MouseEvent) => {
      if (!quickActionsEnabled) return;
      e.preventDefault();
      e.stopPropagation();
      setMobileActionsOpen(true);
    },
    [quickActionsEnabled]
  );

  const handleTouchStartMobile = useCallback(
    (e: TouchEvent) => {
      touchHandlers.handleTouchStart(e);
      if (!quickActionsEnabled) return;
      const touch = e.touches[0];
      if (!touch) return;
      touchGestureRef.current = {
        startX: touch.clientX,
        startY: touch.clientY,
        moved: false
      };
    },
    [quickActionsEnabled, touchHandlers]
  );

  const handleTouchMoveMobile = useCallback(
    (e: TouchEvent) => {
      touchHandlers.handleTouchMove(e);
      if (!quickActionsEnabled || !touchGestureRef.current) return;
      const touch = e.touches[0];
      if (!touch) return;
      const d = Math.hypot(
        touch.clientX - touchGestureRef.current.startX,
        touch.clientY - touchGestureRef.current.startY
      );
      if (d > MOVE_CANCEL_DOUBLE_TAP_PX) {
        touchGestureRef.current.moved = true;
      }
    },
    [quickActionsEnabled, touchHandlers]
  );

  const handleTouchEndMobile = useCallback(
    (e: TouchEvent) => {
      touchHandlers.handleTouchEnd();
      if (!quickActionsEnabled) {
        touchGestureRef.current = null;

        return;
      }
      const moved = touchGestureRef.current?.moved;
      touchGestureRef.current = null;
      if (moved) {
        lastTapRef.current = null;

        return;
      }
      const touch = e.changedTouches[0];
      if (!touch) return;
      const now = Date.now();
      const last = lastTapRef.current;
      if (!last) {
        lastTapRef.current = {
          t: now,
          x: touch.clientX,
          y: touch.clientY
        };

        return;
      }
      const dt = now - last.t;
      const dist = Math.hypot(touch.clientX - last.x, touch.clientY - last.y);
      if (dt < DOUBLE_TAP_INTERVAL_MS && dist < DOUBLE_TAP_MAX_DISTANCE_PX) {
        e.preventDefault();
        e.stopPropagation();
        lastTapRef.current = null;
        setMobileActionsOpen(true);

        return;
      }
      lastTapRef.current = {
        t: now,
        x: touch.clientX,
        y: touch.clientY
      };
    },
    [quickActionsEnabled, touchHandlers]
  );

  const handleTouchCancelMobile = useCallback(
    (e: TouchEvent) => {
      void e;
      touchHandlers.handleTouchEnd();
      touchGestureRef.current = null;
      if (quickActionsEnabled) {
        lastTapRef.current = null;
      }
    },
    [quickActionsEnabled, touchHandlers]
  );

  const { pixelsPerHour, view } = calendar;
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

  const combinedRef = useCallback(
    (node: HTMLDivElement | null) => {
      (nodeRef as React.MutableRefObject<HTMLDivElement | null>).current = node;
      setMoveNodeRef(node);
    },
    [dragInstanceId, props.event.id, setMoveNodeRef]
  );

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
      data-calendar-pan-skip
      className={cn(
        'group group/badge relative h-full min-h-0',
        canDrag && 'touch-none'
      )}
      style={{
        ...style,
        visibility: isMoving ? 'hidden' : 'visible',
        opacity: isMoving ? 0 : 1
      }}
      onTouchStart={handleTouchStartMobile}
      onTouchMove={handleTouchMoveMobile}
      onTouchEnd={handleTouchEndMobile}
      onTouchCancel={handleTouchCancelMobile}
    >
      {canDrag && showResizeTopHandle && (
        <div
          ref={setResizeTopNodeRef}
          className="pointer-events-none group-hover:pointer-events-auto absolute start-0 top-0 end-28 z-10 cursor-row-resize touch-none outline-none focus:outline-none focus-visible:outline-none focus-visible:ring-0"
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
        onDoubleClick={handleMobileDoubleClick}
      >
        <StableMonthEventBadge
          event={props.event}
          showPersonBadge={view !== 'doctor'}
          enableHoverState={!touchScreen.hasTouchCapability}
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
      {quickActionsEnabled && (
        <Drawer open={mobileActionsOpen} onOpenChange={setMobileActionsOpen}>
          <DrawerContent
            fitContent
            side="bottom"
            className="gap-0 px-4 pb-6 pt-0"
          >
            <DrawerHeader className="pb-2 text-start">
              <DrawerTitle className="text-base">
                {t('bigCalendar.eventActionsSheetTitle')}
              </DrawerTitle>
              <DrawerDescription className="sr-only">
                {t('bigCalendar.eventActionsSheetDescription')}
              </DrawerDescription>
            </DrawerHeader>
            <EventHoverActions
              event={props.event}
              variant="sheet"
              onAction={closeMobileActions}
            />
          </DrawerContent>
        </Drawer>
      )}
    </div>
  );
}, areDraggableEventBadgePropsEqual);
