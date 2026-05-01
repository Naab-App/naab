'use client';
import {
  type ReactNode,
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import type {
  DynamicTooltipHandle,
  DynamicTooltipMotionAxis,
  DynamicTooltipPayload
} from '@/@types/common/components/dynamic-tooltip/dynamic-tooltip';
import { Tooltip as TooltipPrimitive } from '@base-ui/react/tooltip';
import { type VariantProps, cva } from 'class-variance-authority';
import { AnimatePresence, type HTMLMotionProps, motion } from 'motion/react';
import { Tooltip, TooltipCreateHandle } from '@/components/ui/tooltip';
import { useDirection } from '@/hooks/common/direction';
import { cn } from '@/utils/common/cn';

export type {
  DynamicTooltipHandle,
  DynamicTooltipMotionAxis,
  DynamicTooltipPayload
} from '@/@types/common/components/dynamic-tooltip/dynamic-tooltip';

const SIZE_TRANSITION = { type: 'spring', bounce: 0, duration: 0.25 } as const;
const TEXT_TRANSITION = { duration: 0.16, ease: 'easeOut' } as const;
const DEFAULT_TOOLTIP_CLOSE_MS = 150;
const TOOLTIP_HORIZONTAL_CHROME_PX = 18;
const TEXT_MOTION_OFFSET_PX = 8;

type TextMotionCustom = { axis: 'x' | 'y'; offset: number };

const TEXT_MOTION_VARIANTS = {
  enter: (custom: TextMotionCustom) => ({
    opacity: 0,
    x: custom.axis === 'x' ? custom.offset : 0,
    y: custom.axis === 'y' ? custom.offset : 0
  }),
  center: { opacity: 1, x: 0, y: 0 },
  exit: (custom: TextMotionCustom) => ({
    opacity: 0,
    x: custom.axis === 'x' ? custom.offset : 0,
    y: custom.axis === 'y' ? custom.offset : 0
  })
} as const;

const tooltipPopupVariants = cva(
  'relative flex h-(--popup-height,auto) w-(--popup-width,auto) origin-(--transform-origin) text-balance rounded-md border bg-clip-padding text-xs shadow-black/5 shadow-md transition-[scale,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] before:pointer-events-none before:absolute before:inset-0 before:rounded-[calc(var(--radius-md)-1px)] before:shadow-[0_1px_--theme(--color-black/4%)] data-ending-style:scale-98 data-starting-style:scale-98 data-ending-style:opacity-0 data-starting-style:opacity-0 data-instant:duration-0 dark:bg-clip-border dark:before:shadow-[0_-1px_--theme(--color-white/8%)]',
  {
    variants: {
      variant: {
        default: 'bg-popover text-popover-foreground',
        error: 'border-black/10 bg-[var(--error-bg)] text-[var(--error)]'
      }
    },
    defaultVariants: {
      variant: 'default'
    }
  }
);

const tooltipContentClassName =
  'relative size-full overflow-clip px-(--viewport-inline-padding) py-1 [--viewport-inline-padding:--spacing(2)] data-instant:transition-none';

export function createDynamicTooltipHandle(): DynamicTooltipHandle {
  return TooltipCreateHandle<DynamicTooltipPayload>();
}

const DynamicTooltipContext = createContext<DynamicTooltipHandle | null>(null);
type DynamicTooltipTextMotionDirection = 'forward' | 'backward';

interface DynamicTooltipActiveTriggerInfo {
  triggerId: string | undefined;
  label: ReactNode;
  width: number | undefined;
}

interface DynamicTooltipTriggerActivationContextValue {
  onTriggerActivate: (
    info: DynamicTooltipActiveTriggerInfo,
    triggerCenterX: number,
    triggerCenterY: number
  ) => void;
}

const DynamicTooltipTriggerActivationContext =
  createContext<DynamicTooltipTriggerActivationContextValue | null>(null);
const DynamicTooltipCloseDelayContext = createContext<number | undefined>(
  undefined
);

function useDynamicTooltipHandleContext(): DynamicTooltipHandle {
  const value = useContext(DynamicTooltipContext);
  if (value == null) {
    throw new Error(
      'DynamicTooltipTrigger must be used within DynamicTooltipProvider'
    );
  }

  return value;
}

export function useOptionalDynamicTooltipHandleContext() {
  return useContext(DynamicTooltipContext);
}

function resolveMotionAxis(
  motionAxis: DynamicTooltipMotionAxis | undefined,
  side: TooltipPrimitive.Positioner.Props['side']
): DynamicTooltipMotionAxis {
  if (motionAxis) {
    return motionAxis;
  }
  // When tooltip sits above/below the trigger row, triggers are laid out horizontally.
  // When tooltip sits to the side of a column of triggers, triggers are stacked vertically.
  return side === 'left' ||
    side === 'right' ||
    side === 'inline-start' ||
    side === 'inline-end'
    ? 'vertical'
    : 'horizontal';
}

interface DynamicTooltipLabelProps {
  activeTriggerInfo: DynamicTooltipActiveTriggerInfo | null;
  textMotionDirection: DynamicTooltipTextMotionDirection;
  motionAxis: DynamicTooltipMotionAxis;
}

function DynamicTooltipLabel(props: DynamicTooltipLabelProps) {
  const label = props.activeTriggerInfo?.label;
  const labelKey =
    props.activeTriggerInfo?.triggerId ??
    (typeof label === 'string' || typeof label === 'number'
      ? String(label)
      : 'dynamic-tooltip-label');
  const axisKey: 'x' | 'y' = props.motionAxis === 'vertical' ? 'y' : 'x';
  const offsetMagnitude =
    props.textMotionDirection === 'forward'
      ? TEXT_MOTION_OFFSET_PX
      : -TEXT_MOTION_OFFSET_PX;
  const textMotionCustom: TextMotionCustom = {
    axis: axisKey,
    offset: offsetMagnitude
  };

  return (
    <span className="relative block min-h-4 overflow-visible">
      <AnimatePresence
        custom={textMotionCustom}
        initial={false}
        mode="popLayout"
      >
        <motion.span
          key={labelKey}
          animate="center"
          className="block min-h-4 w-max whitespace-nowrap [font-family:inherit] text-xs font-normal leading-normal"
          custom={textMotionCustom}
          exit="exit"
          initial="enter"
          transition={TEXT_TRANSITION}
          variants={TEXT_MOTION_VARIANTS}
        >
          {label}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export interface DynamicTooltipProviderProps {
  children: ReactNode;
  handle?: DynamicTooltipHandle;
  disabled?: boolean;
  onOpenChange?: TooltipPrimitive.Root.Props['onOpenChange'];
  side?: TooltipPrimitive.Positioner.Props['side'];
  sideOffset?: number;
  align?: TooltipPrimitive.Positioner.Props['align'];
  collisionPadding?: TooltipPrimitive.Positioner.Props['collisionPadding'];
  className?: string;
  positionerClassName?: string;
  variant?: VariantProps<typeof tooltipPopupVariants>['variant'];
  motionAxis?: DynamicTooltipMotionAxis;
  closeDelay?: number;
}

export function DynamicTooltipProvider(props: DynamicTooltipProviderProps) {
  const internalDynamicTooltipHandle = useMemo(
    () => createDynamicTooltipHandle(),
    []
  );
  const dynamicTooltipHandle = props.handle ?? internalDynamicTooltipHandle;
  const side = props.side ?? 'top';
  const sideOffset = props.sideOffset ?? 4;
  const direction = useDirection();
  const isRtl = direction === 'rtl';
  // When the popup sits above/below the trigger, alignment controls the inline axis,
  // so default to `start` to keep the start edge anchored and let the animated width
  // grow only toward the inline-end side.
  // For `left`/`right`/`inline-*` sides, alignment controls vertical placement only and
  // does not affect width-growth direction, so keep the centered default there.
  const isBlockAxisSide = side === 'top' || side === 'bottom';
  const requestedAlign = props.align ?? (isBlockAxisSide ? 'start' : 'center');
  // base-ui's tooltip positioner uses physical alignment and does NOT mirror
  // `start`/`end` for RTL writing direction. Swap them here so the consumer-facing
  // `align` prop (and the inferred default) behaves logically and the popup's
  // anchored edge is the inline-start of the writing direction in both LTR and RTL.
  const align: TooltipPrimitive.Positioner.Props['align'] =
    isRtl && requestedAlign !== 'center'
      ? requestedAlign === 'start'
        ? 'end'
        : 'start'
      : requestedAlign;
  const collisionPadding = props.collisionPadding ?? 16;
  const motionAxis = resolveMotionAxis(props.motionAxis, side);
  const previousTriggerCenterRef = useRef<{ x: number; y: number } | null>(
    null
  );
  const [textMotionDirection, setTextMotionDirection] =
    useState<DynamicTooltipTextMotionDirection>('forward');
  // Tracking the active trigger's info locally (rather than reading base-ui's
  // payload) lets us populate the popup's width and label synchronously on the
  // same render the popup mounts. Base-ui only updates its payload inside the
  // trigger's useIsoLayoutEffect - i.e. AFTER the first render of a reopen -
  // which causes motion.div to animate from the stale previous-session width
  // to the new one when a user closes the tooltip and reopens it for a
  // different trigger.
  const [activeTriggerInfo, setActiveTriggerInfo] =
    useState<DynamicTooltipActiveTriggerInfo | null>(null);
  const userOnOpenChange = props.onOpenChange;
  const handleOpenChange = useCallback<
    NonNullable<TooltipPrimitive.Root.Props['onOpenChange']>
  >(
    (open, eventDetails) => {
      if (!open) {
        // A fresh open-and-close session should start with no "previous" trigger,
        // so the first hover of the next session doesn't pull a stale direction.
        previousTriggerCenterRef.current = null;
      }
      userOnOpenChange?.(open, eventDetails);
    },
    [userOnOpenChange]
  );
  const handleTriggerActivation = useCallback(
    (
      info: DynamicTooltipActiveTriggerInfo,
      triggerCenterX: number,
      triggerCenterY: number
    ) => {
      setActiveTriggerInfo((currentInfo) => {
        if (
          currentInfo &&
          currentInfo.triggerId === info.triggerId &&
          currentInfo.width === info.width &&
          currentInfo.label === info.label
        ) {
          return currentInfo;
        }
        return info;
      });

      const previous = previousTriggerCenterRef.current;

      if (previous) {
        const deltaX = triggerCenterX - previous.x;
        const deltaY = triggerCenterY - previous.y;
        const primaryDelta = motionAxis === 'vertical' ? deltaY : deltaX;

        if (primaryDelta !== 0) {
          setTextMotionDirection((currentDirection) => {
            const nextDirection: DynamicTooltipTextMotionDirection =
              primaryDelta > 0 ? 'forward' : 'backward';
            return currentDirection === nextDirection
              ? currentDirection
              : nextDirection;
          });
        }
      }

      previousTriggerCenterRef.current = {
        x: triggerCenterX,
        y: triggerCenterY
      };
    },
    [motionAxis]
  );
  const triggerActivationContextValue =
    useMemo<DynamicTooltipTriggerActivationContextValue>(
      () => ({
        onTriggerActivate: handleTriggerActivation
      }),
      [handleTriggerActivation]
    );

  return (
    <TooltipPrimitive.Provider delay={0}>
      <DynamicTooltipTriggerActivationContext.Provider
        value={triggerActivationContextValue}
      >
        <DynamicTooltipCloseDelayContext.Provider value={props.closeDelay}>
          <DynamicTooltipContext.Provider value={dynamicTooltipHandle}>
            <Tooltip
              allowTriggerPress={false}
              disabled={props.disabled}
              handle={dynamicTooltipHandle}
              onOpenChange={handleOpenChange}
            >
              {() => {
                const activeWidth = activeTriggerInfo?.width;
                const popupWidth =
                  activeWidth != null && activeWidth > 0
                    ? activeWidth + TOOLTIP_HORIZONTAL_CHROME_PX
                    : undefined;

                return (
                  <TooltipPrimitive.Portal>
                    <TooltipPrimitive.Positioner
                      align={align}
                      className={cn(
                        'z-[70] h-(--positioner-height) w-(--positioner-width) max-w-(--available-width)',
                        props.positionerClassName
                      )}
                      collisionPadding={collisionPadding}
                      data-slot="dynamic-tooltip-positioner"
                      side={side}
                      sideOffset={sideOffset}
                    >
                      <TooltipPrimitive.Popup
                        className={cn(
                          tooltipPopupVariants({ variant: props.variant }),
                          props.className
                        )}
                        data-slot="dynamic-tooltip-popup"
                        render={(popupProps) => {
                          const {
                            onDrag: _onDrag,
                            onDragStart: _onDragStart,
                            onDragEnd: _onDragEnd,
                            onDragOver: _onDragOver,
                            onDragEnter: _onDragEnter,
                            onDragLeave: _onDragLeave,
                            onDrop: _onDrop,
                            onAnimationStart: _onAnimationStart,
                            onAnimationEnd: _onAnimationEnd,
                            onAnimationIteration: _onAnimationIteration,
                            ...restPopupProps
                          } = popupProps;

                          return (
                            <motion.div
                              {...(restPopupProps as unknown as HTMLMotionProps<'div'>)}
                              animate={
                                popupWidth != null
                                  ? { width: popupWidth }
                                  : undefined
                              }
                              initial={false}
                              transition={SIZE_TRANSITION}
                            />
                          );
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
                      </TooltipPrimitive.Popup>
                    </TooltipPrimitive.Positioner>
                  </TooltipPrimitive.Portal>
                );
              }}
            </Tooltip>
            {props.children}
          </DynamicTooltipContext.Provider>
        </DynamicTooltipCloseDelayContext.Provider>
      </DynamicTooltipTriggerActivationContext.Provider>
    </TooltipPrimitive.Provider>
  );
}

type DynamicTooltipTriggerProps = Omit<
  TooltipPrimitive.Trigger.Props<DynamicTooltipPayload>,
  'handle' | 'payload'
> & {
  label: ReactNode;
  disabled?: boolean;
  closeDelay?: number;
};

export function DynamicTooltipTrigger(props: DynamicTooltipTriggerProps) {
  const dynamicTooltipHandleContext = useDynamicTooltipHandleContext();
  const triggerActivationContext = useContext(
    DynamicTooltipTriggerActivationContext
  );
  const providerCloseDelay = useContext(DynamicTooltipCloseDelayContext);
  const widthMeasureRef = useRef<HTMLSpanElement | null>(null);
  const [measuredWidth, setMeasuredWidth] = useState<number | undefined>(
    undefined
  );
  const {
    label,
    disabled,
    className,
    render,
    closeDelay,
    id,
    onFocus,
    onPointerDown,
    onPointerEnter,
    ...rest
  } = props;
  const triggerId = id == null ? undefined : String(id);
  const reportTriggerActivation = useCallback(
    (element: Element) => {
      if (!(element instanceof HTMLElement)) {
        return;
      }

      const rect = element.getBoundingClientRect();
      const centerX = Math.round(rect.left + rect.width / 2);
      const centerY = Math.round(rect.top + rect.height / 2);

      triggerActivationContext?.onTriggerActivate(
        { triggerId, label, width: measuredWidth },
        centerX,
        centerY
      );
    },
    [triggerActivationContext, triggerId, label, measuredWidth]
  );

  useLayoutEffect(() => {
    if (disabled) {
      return;
    }

    const el = widthMeasureRef.current;
    if (!el) {
      return;
    }

    const measure = () => {
      const next = Math.ceil(el.getBoundingClientRect().width);
      if (next > 0) {
        setMeasuredWidth((prev) => (prev === next ? prev : next));
      }
    };

    measure();

    const observer = new ResizeObserver(measure);
    observer.observe(el);

    return () => {
      observer.disconnect();
    };
  }, [disabled, label]);

  if (!render && (!('children' in rest) || !rest.children)) {
    return null;
  }

  return (
    <>
      <span
        ref={widthMeasureRef}
        className="pointer-events-none fixed -z-10 m-0 block w-max whitespace-nowrap [font-family:inherit] text-xs font-normal leading-normal [inset-block-start:0] [inset-inline-start:-10000px]"
        hidden={disabled}
        style={{ visibility: 'hidden' }}
      >
        {label}
      </span>
      <TooltipPrimitive.Trigger
        className={className}
        closeDelay={
          closeDelay ?? providerCloseDelay ?? DEFAULT_TOOLTIP_CLOSE_MS
        }
        data-slot="dynamic-tooltip-trigger"
        delay={0}
        disabled={disabled}
        handle={dynamicTooltipHandleContext}
        id={id}
        onFocus={(event) => {
          reportTriggerActivation(event.currentTarget);
          onFocus?.(event);
        }}
        onPointerDown={(event) => {
          reportTriggerActivation(event.currentTarget);
          onPointerDown?.(event);
        }}
        onPointerEnter={(event) => {
          reportTriggerActivation(event.currentTarget);
          onPointerEnter?.(event);
        }}
        payload={
          {
            label,
            triggerId,
            width: measuredWidth
          } satisfies DynamicTooltipPayload
        }
        render={render}
        {...rest}
      />
    </>
  );
}
