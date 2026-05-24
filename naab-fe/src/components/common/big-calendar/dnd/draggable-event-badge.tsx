import type { CSSProperties, MouseEvent, TouchEvent } from 'react';
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import type { CalendarEvent } from '@/@types/common/big-calendar';
import { useDraggable } from '@dnd-kit/core';
import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { useCalendarContext } from '@/components/common/big-calendar/calendar-context';
import {
  addPixelDeltaToLength,
  parsePixelLength
} from '@/components/common/big-calendar/dnd/draggable-event-badge/pixel-utils';
import {
  CALENDAR_EVENT_RESIZE_HANDLE_ATTR,
  isCalendarEventResizeHandleTarget
} from '@/components/common/big-calendar/dnd/draggable-event-badge/resize-handle-utils';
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
import {
  CALENDAR_TOUCH_HOLD_MOTION_TRANSITION,
  CALENDAR_TOUCH_HOLD_ROTATE_DEG,
  MIN_BADGE_HEIGHT_PX
} from '@/constants/common/big-calendar-dnd';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import { useTouchScreen } from '@/hooks/common/touch-screen';
import { cn } from '@/utils/common/cn';

const DOUBLE_TAP_INTERVAL_MS = 320;
const DOUBLE_TAP_MAX_DISTANCE_PX = 32;
const MOVE_CANCEL_DOUBLE_TAP_PX = 14;
const MAX_RESIZE_HANDLE_HEIGHT_PX = 12;
const MIN_RESIZE_HANDLE_HEIGHT_PX = 4;
const MAX_TOUCH_RESIZE_HANDLE_HEIGHT_PX = 22;
const MIN_TOUCH_RESIZE_HANDLE_HEIGHT_PX = 14;
const MIN_DRAG_CENTER_ZONE_HEIGHT_PX = 16;
const RESIZE_HANDLE_BASE_CLASS =
  'z-20 cursor-row-resize touch-none outline-none focus:outline-none focus-visible:outline-none focus-visible:ring-0';

export { MIN_BADGE_HEIGHT_PX } from '@/constants/common/big-calendar-dnd';

interface DraggableEventBadgeProps {
  event: CalendarEvent;
  dragInstanceId?: string;
  style?: CSSProperties;
  displayStartDate?: string;
  displayEndDate?: string;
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
    (previous.displayStartDate ?? '') === (next.displayStartDate ?? '') &&
    (previous.displayEndDate ?? '') === (next.displayEndDate ?? '') &&
    !!previous.isResizing === !!next.isResizing &&
    (previous.resizeDeltaMinutes ?? 0) === (next.resizeDeltaMinutes ?? 0) &&
    !!previous.isResizingTop === !!next.isResizingTop &&
    (previous.resizeTopDeltaMinutes ?? 0) ===
      (next.resizeTopDeltaMinutes ?? 0) &&
    !!previous.disableDragDrop === !!next.disableDragDrop &&
    (previous.activeEventId ?? null) === (next.activeEventId ?? null) &&
    (previous.dragInstanceId ?? '') === (next.dragInstanceId ?? '') &&
    !!previous.showResizeTopHandle === !!next.showResizeTopHandle &&
    !!previous.showResizeBottomHandle === !!next.showResizeBottomHandle &&
    !!previous.disableInternalResizeLayoutPreview ===
      !!next.disableInternalResizeLayoutPreview
  );
}

function buildBadgeLayoutStyle(options: {
  baseStyle?: CSSProperties;
  shouldPreviewResizeLayout: boolean;
  isBeingResizedTop: boolean;
  requestedHeightDeltaPx: number;
  requestedTopShiftPx: number;
  lastIdleHeightPx: number | null;
}): CSSProperties {
  const resolvedMinHeightPx = Math.max(
    MIN_BADGE_HEIGHT_PX,
    parsePixelLength(options.baseStyle?.minHeight) ?? MIN_BADGE_HEIGHT_PX
  );
  const style: CSSProperties = {
    ...options.baseStyle,
    minHeight: `${resolvedMinHeightPx}px`
  };
  if (!options.shouldPreviewResizeLayout) return style;

  const baseHeightPx =
    parsePixelLength(options.baseStyle?.height) ?? options.lastIdleHeightPx;

  if (baseHeightPx !== null) {
    const unclampedHeightPx = baseHeightPx + options.requestedHeightDeltaPx;
    const nextHeightPx = Math.max(resolvedMinHeightPx, unclampedHeightPx);
    const appliedTopShiftPx =
      options.requestedTopShiftPx - (nextHeightPx - unclampedHeightPx);

    style.height = `${nextHeightPx}px`;
    style.marginTop = addPixelDeltaToLength(
      options.baseStyle?.marginTop,
      appliedTopShiftPx,
      `${appliedTopShiftPx}px`
    );

    return style;
  }

  style.height = addPixelDeltaToLength(
    options.baseStyle?.height,
    options.requestedHeightDeltaPx,
    `calc(100% + ${options.requestedHeightDeltaPx}px)`
  );
  if (options.isBeingResizedTop) {
    style.marginTop = addPixelDeltaToLength(
      options.baseStyle?.marginTop,
      options.requestedTopShiftPx,
      `${options.requestedTopShiftPx}px`
    );
  }

  return style;
}

type DraggableHandleBindings = Pick<
  ReturnType<typeof useDraggable>,
  'listeners' | 'attributes' | 'setNodeRef'
>;

interface CalendarResizeHandleProps extends DraggableHandleBindings {
  edge: 'top' | 'bottom';
  height: string;
  pointerClass: string;
  touchStrips: boolean;
}

function CalendarResizeHandle(props: CalendarResizeHandleProps) {
  return (
    <div
      ref={props.setNodeRef}
      {...{ [CALENDAR_EVENT_RESIZE_HANDLE_ATTR]: props.edge }}
      className={cn(
        'absolute touch-none',
        RESIZE_HANDLE_BASE_CLASS,
        props.edge === 'top'
          ? cn(
              'start-0 top-0',
              props.touchStrips ? 'end-0' : 'end-28'
            )
          : 'inset-x-0 bottom-0',
        props.pointerClass
      )}
      style={{ height: props.height }}
      {...props.listeners}
      {...props.attributes}
    />
  );
}

export const DraggableEventBadge = memo(function DraggableEventBadge(
  props: DraggableEventBadgeProps
) {
  const nodeRef = useRef<HTMLDivElement>(null);
  const lastIdleHeightRef = useRef<number | null>(null);
  const lastTapRef = useRef<{ t: number; x: number; y: number } | null>(null);
  const touchGestureRef = useRef<{
    startX: number;
    startY: number;
    moved: boolean;
  } | null>(null);
  const disableDragDrop = props.disableDragDrop ?? false;
  const isReadOnly = props.event.isReadOnly ?? false;
  const canDrag = !disableDragDrop && !isReadOnly;
  const dragInstanceId = props.dragInstanceId ?? String(props.event.id);
  const showResizeTopHandle = props.showResizeTopHandle ?? true;
  const showResizeBottomHandle = props.showResizeBottomHandle ?? true;
  const disableInternalResizeLayoutPreview =
    props.disableInternalResizeLayoutPreview ?? false;
  const touchScreen = useTouchScreen();
  const { isMobile } = useBreakpoint();
  const useTouchResizeStrips = isMobile || touchScreen.hasTouchCapability;
  const calendar = useCalendarContext();
  const { t } = useTranslation();
  const [mobileActionsOpen, setMobileActionsOpen] = useState(false);
  const quickActionsEnabled =
    isMobile && hasCalendarEventQuickActions(props.event, calendar);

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
    isMoveDragging,
    { shouldIgnoreTouch: isCalendarEventResizeHandleTarget }
  );

  useEffect(() => {
    if (!isMobile) setMobileActionsOpen(false);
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
      if (isCalendarEventResizeHandleTarget(e.target)) return;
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
      if (isCalendarEventResizeHandleTarget(e.target)) return;
      touchHandlers.handleTouchMove(e);
      const gesture = touchGestureRef.current;
      if (!quickActionsEnabled || !gesture) return;
      const touch = e.touches[0];
      if (!touch) return;
      if (
        Math.hypot(
          touch.clientX - gesture.startX,
          touch.clientY - gesture.startY
        ) > MOVE_CANCEL_DOUBLE_TAP_PX
      ) {
        gesture.moved = true;
      }
    },
    [quickActionsEnabled, touchHandlers]
  );

  const handleTouchEndMobile = useCallback(
    (e: TouchEvent) => {
      if (isCalendarEventResizeHandleTarget(e.target)) return;
      touchHandlers.handleTouchEnd();
      if (!quickActionsEnabled) {
        touchGestureRef.current = null;
        return;
      }
      const gesture = touchGestureRef.current;
      touchGestureRef.current = null;
      if (gesture?.moved) {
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

  const handleTouchCancelMobile = useCallback(() => {
    touchHandlers.handleTouchEnd();
    touchGestureRef.current = null;
    if (quickActionsEnabled) lastTapRef.current = null;
  }, [quickActionsEnabled, touchHandlers]);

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

  const layoutStyle = buildBadgeLayoutStyle({
    baseStyle: props.style,
    shouldPreviewResizeLayout,
    isBeingResizedTop,
    requestedHeightDeltaPx: resizeHeightDelta - resizeTopHeightDelta,
    requestedTopShiftPx: isBeingResizedTop ? resizeTopHeightDelta : 0,
    lastIdleHeightPx: lastIdleHeightRef.current
  });

  const combinedRef = useCallback(
    (node: HTMLDivElement | null) => {
      nodeRef.current = node;
      setMoveNodeRef(node);
    },
    [setMoveNodeRef]
  );

  const hasDisplayDatePreview =
    props.displayStartDate !== undefined || props.displayEndDate !== undefined;
  const previewResizeDeltaMinutes =
    isBeingResized && !hasDisplayDatePreview
      ? props.resizeDeltaMinutes
      : undefined;
  const previewResizeTopDeltaMinutes =
    isBeingResizedTop && !hasDisplayDatePreview
      ? props.resizeTopDeltaMinutes
      : undefined;
  const resizeHandleHeight = `clamp(${
    useTouchResizeStrips
      ? MIN_TOUCH_RESIZE_HANDLE_HEIGHT_PX
      : MIN_RESIZE_HANDLE_HEIGHT_PX
  }px, calc((100% - ${MIN_DRAG_CENTER_ZONE_HEIGHT_PX}px) / 2), ${
    useTouchResizeStrips
      ? MAX_TOUCH_RESIZE_HANDLE_HEIGHT_PX
      : MAX_RESIZE_HANDLE_HEIGHT_PX
  }px)`;
  const resizeHandlePointerClass = useTouchResizeStrips
    ? 'pointer-events-auto'
    : 'pointer-events-none group-hover:pointer-events-auto';
  const monthEventBadge = (
    <MonthEventBadge
      event={props.event}
      displayTitle={props.event.patientName}
      displayStartDate={props.displayStartDate}
      displayEndDate={props.displayEndDate}
      showPersonBadge={view !== 'doctor'}
      enableHoverState={!touchScreen.hasTouchCapability}
      showDragHoverIndicator={false}
      showFocusRing={false}
      previewResizeDeltaMinutes={previewResizeDeltaMinutes}
      previewResizeTopDeltaMinutes={previewResizeTopDeltaMinutes}
    />
  );

  return (
    <EventContextMenu
      event={props.event}
      isDragging={!!props.activeEventId || isMoveDragging}
    >
      <div
        ref={combinedRef}
        data-calendar-pan-skip
        className={cn(
          'group group/badge relative h-full min-h-0',
          canDrag && 'touch-none'
        )}
        style={{
          ...layoutStyle,
          visibility: isMoving ? 'hidden' : 'visible',
          opacity: isMoving ? 0 : 1
        }}
        onTouchStart={handleTouchStartMobile}
        onTouchMove={handleTouchMoveMobile}
        onTouchEnd={handleTouchEndMobile}
        onTouchCancel={handleTouchCancelMobile}
      >
        {canDrag && showResizeTopHandle && (
          <CalendarResizeHandle
            edge="top"
            setNodeRef={setResizeTopNodeRef}
            listeners={resizeTopListeners}
            attributes={resizeTopAttributes}
            height={resizeHandleHeight}
            pointerClass={resizeHandlePointerClass}
            touchStrips={useTouchResizeStrips}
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
          {touchScreen.hasTouchCapability ? (
            <motion.div
              className="h-full min-h-0 origin-center"
              animate={{
                rotate: touchHandlers.isTouchHoldFeedback
                  ? CALENDAR_TOUCH_HOLD_ROTATE_DEG
                  : 0
              }}
              transition={CALENDAR_TOUCH_HOLD_MOTION_TRANSITION}
            >
              {monthEventBadge}
            </motion.div>
          ) : (
            monthEventBadge
          )}
        </div>
        {canDrag && showResizeBottomHandle && (
          <CalendarResizeHandle
            edge="bottom"
            setNodeRef={setResizeNodeRef}
            listeners={resizeListeners}
            attributes={resizeAttributes}
            height={resizeHandleHeight}
            pointerClass={resizeHandlePointerClass}
            touchStrips={useTouchResizeStrips}
          />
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
                onAction={() => setMobileActionsOpen(false)}
              />
            </DrawerContent>
          </Drawer>
        )}
      </div>
    </EventContextMenu>
  );
}, areDraggableEventBadgePropsEqual);
