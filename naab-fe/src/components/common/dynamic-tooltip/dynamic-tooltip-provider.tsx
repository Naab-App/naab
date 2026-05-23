'use client';

import {
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import { createPortal } from 'react-dom';
import type {
  DynamicTooltipMotionAxis,
  DynamicTooltipProviderProps,
  DynamicTooltipStyle
} from '@/@types/common/components/dynamic-tooltip/dynamic-tooltip';
import { DynamicTooltipContext } from '@/components/common/dynamic-tooltip/dynamic-tooltip-context';
import {
  createDynamicTooltipHandle,
  isInternalDynamicTooltipHandle
} from '@/components/common/dynamic-tooltip/dynamic-tooltip-handle';
import type {
  ActiveTriggerInfo,
  DynamicTooltipController,
  DynamicTooltipTextMotionDirection,
  TriggerRegistration
} from '@/components/common/dynamic-tooltip/dynamic-tooltip-internal-types';
import { DynamicTooltipLabel } from '@/components/common/dynamic-tooltip/dynamic-tooltip-label';
import {
  getPositionTarget,
  getTooltipLayout,
  isElementTarget,
  resolveMotionAxis,
  resolveWidthAnchor
} from '@/components/common/dynamic-tooltip/dynamic-tooltip-layout';
import {
  DEFAULT_COLLISION_PADDING,
  DEFAULT_LABEL_HEIGHT_PX,
  DEFAULT_LABEL_WIDTH_PX,
  DEFAULT_TOOLTIP_CLOSE_MS,
  DEFAULT_TOOLTIP_OPEN_MS,
  POSITION_TRANSITION,
  SIZE_TRANSITION,
  tooltipContentClassName,
  tooltipPopupVariants
} from '@/components/common/dynamic-tooltip/dynamic-tooltip-styles';
import { useDirection } from '@/hooks/common/direction';
import { cn } from '@/utils/common/cn';
import { AnimatePresence, motion } from 'motion/react';

export function DynamicTooltipProvider(props: DynamicTooltipProviderProps) {
  const [fallbackHandle] = useState(createDynamicTooltipHandle);
  const dynamicTooltipHandle = props.handle ?? fallbackHandle;
  const direction = useDirection();
  const isRtl = direction === 'rtl';
  const side = props.side ?? 'top';
  const isBlockAxisSide = side === 'top' || side === 'bottom';
  const align = props.align ?? (isBlockAxisSide ? 'start' : 'center');
  const sideOffset = props.sideOffset ?? 4;
  const openDelay = props.openDelay ?? DEFAULT_TOOLTIP_OPEN_MS;
  const closeDelay = props.closeDelay ?? DEFAULT_TOOLTIP_CLOSE_MS;
  const resetOpenDelayOnTriggerChange =
    props.resetOpenDelayOnTriggerChange ?? false;
  const collisionPadding = props.collisionPadding ?? DEFAULT_COLLISION_PADDING;
  const motionAxis = resolveMotionAxis(props.motionAxis, side);
  const widthAnchor = resolveWidthAnchor(side, align, isRtl);
  const triggerRegistryRef = useRef<Map<string, TriggerRegistration>>(
    new Map()
  );
  const popupRef = useRef<HTMLDivElement | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const previousTriggerCenterRef = useRef<{ x: number; y: number } | null>(
    null
  );
  const [isOpen, setIsOpen] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [activeTriggerInfo, setActiveTriggerInfo] =
    useState<ActiveTriggerInfo | null>(null);
  const [textMotionDirection, setTextMotionDirection] =
    useState<DynamicTooltipTextMotionDirection>('forward');

  const isOpenRef = useRef(isOpen);
  const activeTriggerInfoRef = useRef<ActiveTriggerInfo | null>(
    activeTriggerInfo
  );
  const onOpenChangeRef = useRef(props.onOpenChange);
  const disabledRef = useRef(props.disabled);
  const isRtlRef = useRef(isRtl);
  const motionAxisRef = useRef<DynamicTooltipMotionAxis>(motionAxis);
  const closeDelayRef = useRef(closeDelay);

  useLayoutEffect(() => {
    isOpenRef.current = isOpen;
  }, [isOpen]);

  useLayoutEffect(() => {
    activeTriggerInfoRef.current = activeTriggerInfo;
  }, [activeTriggerInfo]);

  useLayoutEffect(() => {
    onOpenChangeRef.current = props.onOpenChange;
    disabledRef.current = props.disabled;
    isRtlRef.current = isRtl;
    motionAxisRef.current = motionAxis;
    closeDelayRef.current = closeDelay;
  });

  const clearCloseTimer = useCallback(() => {
    if (closeTimerRef.current != null) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const closeTooltip = useCallback(() => {
    clearCloseTimer();
    setIsOpen((currentOpen) => {
      if (currentOpen) {
        onOpenChangeRef.current?.(false);
      }

      return false;
    });
    previousTriggerCenterRef.current = null;
  }, [clearCloseTimer]);

  const scheduleClose = useCallback(() => {
    clearCloseTimer();
    closeTimerRef.current = setTimeout(closeTooltip, closeDelayRef.current);
  }, [clearCloseTimer, closeTooltip]);

  const updateActiveTrigger = useCallback(
    (triggerId: string) => {
      if (disabledRef.current) {
        return;
      }

      const registration = triggerRegistryRef.current.get(triggerId);

      if (!registration || registration.disabled) {
        return;
      }

      clearCloseTimer();

      const rect = registration.element.getBoundingClientRect();
      const triggerCenter = {
        x: Math.round(rect.left + rect.width / 2),
        y: Math.round(rect.top + rect.height / 2)
      };
      const previous = previousTriggerCenterRef.current;

      if (previous) {
        const deltaX = triggerCenter.x - previous.x;
        const deltaY = triggerCenter.y - previous.y;
        const primaryDelta =
          motionAxisRef.current === 'vertical'
            ? deltaY
            : isRtlRef.current
              ? -deltaX
              : deltaX;

        if (primaryDelta !== 0) {
          setTextMotionDirection(primaryDelta > 0 ? 'forward' : 'backward');
        }
      }

      previousTriggerCenterRef.current = triggerCenter;
      setActiveTriggerInfo({
        triggerId,
        label: registration.label,
        width: registration.width ?? DEFAULT_LABEL_WIDTH_PX,
        height: registration.height ?? DEFAULT_LABEL_HEIGHT_PX,
        rect
      });
      setIsMounted(true);
      setIsOpen((currentOpen) => {
        if (!currentOpen) {
          onOpenChangeRef.current?.(true);
        }

        return true;
      });
    },
    [clearCloseTimer]
  );

  const registerTrigger = useCallback(
    (triggerId: string, registration: TriggerRegistration) => {
      triggerRegistryRef.current.set(triggerId, registration);
      setActiveTriggerInfo((currentInfo) => {
        if (!currentInfo || currentInfo.triggerId !== triggerId) {
          return currentInfo;
        }

        const nextWidth = registration.width ?? currentInfo.width;
        const nextHeight = registration.height ?? currentInfo.height;

        if (
          currentInfo.label === registration.label &&
          currentInfo.width === nextWidth &&
          currentInfo.height === nextHeight
        ) {
          return currentInfo;
        }

        return {
          ...currentInfo,
          label: registration.label,
          width: nextWidth,
          height: nextHeight,
          rect: registration.element.getBoundingClientRect()
        };
      });
    },
    []
  );

  const unregisterTrigger = useCallback(
    (triggerId: string, element: HTMLElement | null) => {
      const currentRegistration = triggerRegistryRef.current.get(triggerId);

      if (!currentRegistration || currentRegistration.element !== element) {
        return;
      }

      triggerRegistryRef.current.delete(triggerId);

      if (activeTriggerInfoRef.current?.triggerId === triggerId) {
        closeTooltip();
      }
    },
    [closeTooltip]
  );

  const getTriggerIdForTarget = useCallback((target: EventTarget | null) => {
    if (!isElementTarget(target)) {
      return null;
    }

    for (const [triggerId, registration] of triggerRegistryRef.current) {
      if (registration.element.contains(target)) {
        return triggerId;
      }
    }

    return null;
  }, []);

  const containsInteractiveTarget = useCallback(
    (target: EventTarget | null) => {
      if (!isElementTarget(target)) {
        return false;
      }

      if (popupRef.current?.contains(target)) {
        return true;
      }

      return getTriggerIdForTarget(target) != null;
    },
    [getTriggerIdForTarget]
  );

  const controller = useMemo<DynamicTooltipController>(
    () => ({
      open: (triggerId?: string) => {
        const fallbackTriggerId =
          triggerId ?? activeTriggerInfoRef.current?.triggerId ?? null;

        if (fallbackTriggerId) {
          updateActiveTrigger(fallbackTriggerId);
        }
      },
      close: closeTooltip,
      isOpen: () => isOpenRef.current
    }),
    [closeTooltip, updateActiveTrigger]
  );

  useLayoutEffect(() => {
    if (!isInternalDynamicTooltipHandle(dynamicTooltipHandle)) {
      return;
    }

    dynamicTooltipHandle.setController(controller);

    return () => {
      dynamicTooltipHandle.setController(null);
    };
  }, [controller, dynamicTooltipHandle]);

  useLayoutEffect(() => {
    return () => {
      clearCloseTimer();
    };
  }, [clearCloseTimer]);

  useLayoutEffect(() => {
    if (props.disabled) {
      closeTooltip();
    }
  }, [closeTooltip, props.disabled]);

  const activeTriggerId = activeTriggerInfo?.triggerId ?? null;

  useLayoutEffect(() => {
    if (!isOpen || activeTriggerId == null) {
      return;
    }

    const updateLayout = () => {
      const registration = triggerRegistryRef.current.get(activeTriggerId);

      if (!registration) {
        return;
      }

      const newRect = registration.element.getBoundingClientRect();

      setActiveTriggerInfo((currentInfo) => {
        if (!currentInfo || currentInfo.triggerId !== activeTriggerId) {
          return currentInfo;
        }

        const previousRect = currentInfo.rect;

        if (
          previousRect.left === newRect.left &&
          previousRect.top === newRect.top &&
          previousRect.right === newRect.right &&
          previousRect.bottom === newRect.bottom &&
          previousRect.width === newRect.width &&
          previousRect.height === newRect.height
        ) {
          return currentInfo;
        }

        return { ...currentInfo, rect: newRect };
      });
    };

    window.addEventListener('resize', updateLayout);
    window.addEventListener('scroll', updateLayout, true);

    const registration = triggerRegistryRef.current.get(activeTriggerId);
    const observer = new ResizeObserver(updateLayout);

    if (registration) {
      observer.observe(registration.element);
    }

    return () => {
      window.removeEventListener('resize', updateLayout);
      window.removeEventListener('scroll', updateLayout, true);
      observer.disconnect();
    };
  }, [activeTriggerId, isOpen]);

  const contextValue = useMemo(
    () => ({
      handle: dynamicTooltipHandle,
      isOpen,
      activeTriggerId,
      openDelay,
      registerTrigger,
      unregisterTrigger,
      activateTrigger: updateActiveTrigger,
      closeTooltip,
      scheduleClose,
      cancelClose: clearCloseTimer,
      resetOpenDelayOnTriggerChange,
      getTriggerIdForTarget,
      containsInteractiveTarget
    }),
    [
      activeTriggerId,
      clearCloseTimer,
      closeTooltip,
      containsInteractiveTarget,
      dynamicTooltipHandle,
      getTriggerIdForTarget,
      isOpen,
      openDelay,
      registerTrigger,
      resetOpenDelayOnTriggerChange,
      scheduleClose,
      unregisterTrigger,
      updateActiveTrigger
    ]
  );

  const layout =
    isOpen && activeTriggerInfo && typeof window !== 'undefined'
      ? getTooltipLayout({
          activeTriggerInfo,
          side,
          align,
          sideOffset,
          collisionPadding,
          isRtl
        })
      : null;
  const positionTarget = layout ? getPositionTarget(layout) : undefined;
  const popupStyle: DynamicTooltipStyle = {
    '--transform-origin':
      widthAnchor === 'right'
        ? 'right center'
        : widthAnchor === 'left'
          ? 'left center'
          : 'center center'
  };

  return (
    <DynamicTooltipContext.Provider value={contextValue}>
      {props.children}
      {typeof document !== 'undefined' &&
        isMounted &&
        createPortal(
          <AnimatePresence
            initial={false}
            onExitComplete={() => setIsMounted(false)}
          >
            {isOpen && activeTriggerInfo && layout && (
              <motion.div
                ref={popupRef}
                animate={positionTarget}
                className={cn(
                  tooltipPopupVariants({ variant: props.variant }),
                  props.positionerClassName,
                  props.className
                )}
                data-slot="dynamic-tooltip-popup"
                exit={{ opacity: 0, scale: 0.98 }}
                initial={{ opacity: 0, scale: 0.98, ...positionTarget }}
                onPointerEnter={clearCloseTimer}
                onPointerLeave={(event) => {
                  if (!containsInteractiveTarget(event.relatedTarget)) {
                    scheduleClose();
                  }
                }}
                style={popupStyle}
                transition={{
                  left: POSITION_TRANSITION,
                  right: POSITION_TRANSITION,
                  top: POSITION_TRANSITION,
                  width: SIZE_TRANSITION,
                  height: SIZE_TRANSITION,
                  opacity: { duration: 0.12 },
                  scale: { duration: 0.12 }
                }}
              >
                <div
                  className={tooltipContentClassName}
                  data-slot="dynamic-tooltip-content"
                >
                  <DynamicTooltipLabel
                    activeTriggerInfo={activeTriggerInfo}
                    motionAxis={motionAxis}
                    textMotionDirection={textMotionDirection}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </DynamicTooltipContext.Provider>
  );
}
