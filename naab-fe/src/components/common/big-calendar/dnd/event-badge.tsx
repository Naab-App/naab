import type { CSSProperties, FocusEvent, PointerEvent } from 'react';
import { memo, useCallback, useEffect, useState } from 'react';
import { useCalendarContext } from '@/components/common/big-calendar/calendar-context';
import {
  DraggableEventBadge,
  type DraggableEventBadgeProps
} from '@/components/common/big-calendar/dnd/draggable-event-badge';
import { parsePixelLength } from '@/components/common/big-calendar/dnd/draggable-event-badge/pixel-utils';
import { EventContextMenu } from '@/components/common/big-calendar/shared/event-context-menu';
import { MonthEventBadge } from '@/components/common/big-calendar/shared/month-event-badge';
import { MIN_BADGE_HEIGHT_PX } from '@/constants/common/big-calendar-dnd';
import { useTouchScreen } from '@/hooks/common/touch-screen';
import { cn } from '@/utils/common/cn';

interface StaticEventBadgeProps extends DraggableEventBadgeProps {
  onUpgradeInteraction?: () => void;
}

function areEventBadgePropsEqual(
  previous: DraggableEventBadgeProps,
  next: DraggableEventBadgeProps
) {
  return (
    previous.event === next.event &&
    previous.style === next.style &&
    (previous.layoutSize?.height ?? 0) === (next.layoutSize?.height ?? 0) &&
    (previous.layoutSize?.width ?? 0) === (next.layoutSize?.width ?? 0) &&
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
    !!previous.showResizeBottomHandle === !!next.showResizeBottomHandle
  );
}

function areStaticEventBadgePropsEqual(
  previous: StaticEventBadgeProps,
  next: StaticEventBadgeProps
) {
  return (
    areEventBadgePropsEqual(previous, next) &&
    previous.onUpgradeInteraction === next.onUpgradeInteraction
  );
}

function shouldStayStatic(props: DraggableEventBadgeProps): boolean {
  const disableDragDrop = props.disableDragDrop ?? false;
  const isReadOnly = props.event.isReadOnly ?? false;

  return disableDragDrop || isReadOnly;
}

function shouldForceUpgrade(props: DraggableEventBadgeProps): boolean {
  return (
    (props.activeEventId ?? null) === props.event.id ||
    !!props.isResizing ||
    !!props.isResizingTop
  );
}

const StaticEventBadge = memo(function StaticEventBadge(
  props: StaticEventBadgeProps
) {
  const calendar = useCalendarContext();
  const touchScreen = useTouchScreen();
  const disableDragDrop = props.disableDragDrop ?? false;
  const isReadOnly = props.event.isReadOnly ?? false;
  const canDrag = !disableDragDrop && !isReadOnly;
  const { view } = calendar;
  const resolvedMinHeightPx = Math.max(
    MIN_BADGE_HEIGHT_PX,
    parsePixelLength(props.style?.minHeight) ?? MIN_BADGE_HEIGHT_PX
  );
  const style: CSSProperties = {
    ...props.style,
    minHeight: `${resolvedMinHeightPx}px`
  };

  const handleUpgradeInteraction = useCallback(() => {
    props.onUpgradeInteraction?.();
  }, [props.onUpgradeInteraction]);

  const handlePointerEnter = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      void event;
      handleUpgradeInteraction();
    },
    [handleUpgradeInteraction]
  );

  const handleFocus = useCallback(
    (event: FocusEvent<HTMLDivElement>) => {
      void event;
      handleUpgradeInteraction();
    },
    [handleUpgradeInteraction]
  );

  const handlePointerDown = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      void event;
      handleUpgradeInteraction();
    },
    [handleUpgradeInteraction]
  );

  const handleTouchStart = useCallback(() => {
    handleUpgradeInteraction();
  }, [handleUpgradeInteraction]);

  return (
    <EventContextMenu event={props.event} isDragging={false}>
      <div
        data-calendar-pan-skip
        className={cn(
          'group group/badge relative h-full min-h-0',
          canDrag && 'touch-none'
        )}
        style={style}
        onPointerEnter={
          props.onUpgradeInteraction ? handlePointerEnter : undefined
        }
        onFocus={props.onUpgradeInteraction ? handleFocus : undefined}
        onPointerDown={
          props.onUpgradeInteraction ? handlePointerDown : undefined
        }
        onTouchStart={props.onUpgradeInteraction ? handleTouchStart : undefined}
      >
        <div
          className={cn(
            'h-full min-h-0 outline-none focus:outline-none focus-visible:outline-none focus-visible:ring-0',
            disableDragDrop || isReadOnly
              ? isReadOnly
                ? 'cursor-default'
                : 'cursor-pointer'
              : 'cursor-grab active:cursor-grabbing'
          )}
        >
          <MonthEventBadge
            event={props.event}
            displayTitle={props.event.patientName}
            displayStartDate={props.displayStartDate}
            displayEndDate={props.displayEndDate}
            showPersonBadge={view !== 'doctor'}
            enableHoverState={!touchScreen.hasTouchCapability}
            showFocusRing={false}
          />
        </div>
      </div>
    </EventContextMenu>
  );
}, areStaticEventBadgePropsEqual);

export const EventBadge = memo(function EventBadge(
  props: DraggableEventBadgeProps
) {
  const stayStatic = shouldStayStatic(props);
  const forceUpgrade = shouldForceUpgrade(props);
  const [isUpgraded, setIsUpgraded] = useState(false);

  useEffect(() => {
    if (!stayStatic && forceUpgrade) {
      setIsUpgraded(true);
    }
  }, [forceUpgrade, stayStatic]);

  const handleUpgradeInteraction = useCallback(() => {
    setIsUpgraded(true);
  }, []);

  if (stayStatic) {
    return <StaticEventBadge {...props} />;
  }

  if (isUpgraded || forceUpgrade) {
    return <DraggableEventBadge {...props} />;
  }

  return (
    <StaticEventBadge
      {...props}
      onUpgradeInteraction={handleUpgradeInteraction}
    />
  );
}, areEventBadgePropsEqual);
