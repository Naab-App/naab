'use client';
import {
  type ReactNode,
  createContext,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import type {
  DynamicTooltipHandle,
  DynamicTooltipPayload
} from '@/@types/common/components/dynamic-tooltip/dynamic-tooltip';
import { Tooltip as TooltipPrimitive } from '@base-ui/react/tooltip';
import { type VariantProps, cva } from 'class-variance-authority';
import { type HTMLMotionProps, motion } from 'motion/react';
import { Tooltip, TooltipCreateHandle } from '@/components/ui/tooltip';
import { cn } from '@/utils/common/cn';

export type {
  DynamicTooltipHandle,
  DynamicTooltipPayload
} from '@/@types/common/components/dynamic-tooltip/dynamic-tooltip';

const SIZE_TRANSITION = { type: 'spring', bounce: 0, duration: 0.25 } as const;
const DEFAULT_TOOLTIP_CLOSE_MS = 1000;
const TOOLTIP_HORIZONTAL_CHROME_PX = 18;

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

const tooltipViewportClassName =
  "relative size-full overflow-clip px-(--viewport-inline-padding) py-1 [--viewport-inline-padding:--spacing(2)] data-instant:transition-none **:data-current:opacity-100 **:data-previous:opacity-100 **:data-current:translate-y-0 **:data-previous:translate-y-0 **:data-current:transition-[opacity,transform] **:data-previous:transition-[opacity,transform] **:data-current:duration-200 **:data-previous:duration-180 **:data-current:ease-[cubic-bezier(0.22,1,0.36,1)] **:data-previous:ease-[cubic-bezier(0.22,1,0.36,1)] **:data-previous:w-[calc(var(--popup-width)-2*var(--viewport-inline-padding))] **:data-previous:truncate **:data-current:data-ending-style:opacity-0 **:data-current:data-starting-style:opacity-0 **:data-previous:data-ending-style:opacity-0 **:data-previous:data-starting-style:opacity-0 [&[data-activation-direction~='right']_[data-current][data-starting-style]]:translate-y-3 [&[data-activation-direction~='down']_[data-current][data-starting-style]]:translate-y-3 [&[data-activation-direction~='right']_[data-previous][data-ending-style]]:-translate-y-3 [&[data-activation-direction~='down']_[data-previous][data-ending-style]]:-translate-y-3 [&[data-activation-direction~='left']_[data-current][data-starting-style]]:-translate-y-3 [&[data-activation-direction~='up']_[data-current][data-starting-style]]:-translate-y-3 [&[data-activation-direction~='left']_[data-previous][data-ending-style]]:translate-y-3 [&[data-activation-direction~='up']_[data-previous][data-ending-style]]:translate-y-3";

export function createDynamicTooltipHandle(): DynamicTooltipHandle {
  return TooltipCreateHandle<DynamicTooltipPayload>();
}

const DynamicTooltipContext = createContext<DynamicTooltipHandle | null>(null);

function useDynamicTooltipHandleContext(): DynamicTooltipHandle {
  const value = useContext(DynamicTooltipContext);
  if (value == null) {
    throw new Error(
      'DynamicTooltipTrigger must be used within DynamicTooltipProvider'
    );
  }

  return value;
}

interface DynamicTooltipLabelProps {
  payloadFromRoot: DynamicTooltipPayload | undefined;
}

function DynamicTooltipLabel(props: DynamicTooltipLabelProps) {
  const label = props.payloadFromRoot?.label;

  return (
    <span className="block min-h-4 w-max whitespace-nowrap [font-family:inherit] text-xs font-normal leading-normal">
      {label}
    </span>
  );
}

interface DynamicTooltipProviderProps {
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
}

export function DynamicTooltipProvider(props: DynamicTooltipProviderProps) {
  const internalDynamicTooltipHandle = useMemo(
    () => createDynamicTooltipHandle(),
    []
  );
  const dynamicTooltipHandle = props.handle ?? internalDynamicTooltipHandle;
  const side = props.side ?? 'top';
  const sideOffset = props.sideOffset ?? 4;
  const align = props.align ?? 'center';
  const collisionPadding = props.collisionPadding ?? 16;

  return (
    <TooltipPrimitive.Provider delay={0}>
      <DynamicTooltipContext.Provider value={dynamicTooltipHandle}>
        <Tooltip
          allowTriggerPress={false}
          disabled={props.disabled}
          handle={dynamicTooltipHandle}
          onOpenChange={props.onOpenChange}
        >
          {({ payload }) => {
            return (
              <TooltipPrimitive.Portal>
                <TooltipPrimitive.Positioner
                  align={align}
                  className={cn(
                    'z-[70] h-(--positioner-height) w-(--positioner-width) max-w-(--available-width) transition-[top,left,right,bottom,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] data-instant:transition-none',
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
                      const payloadWidth = (
                        payload as DynamicTooltipPayload | undefined
                      )?.width;
                      const popupWidth =
                        payloadWidth != null && payloadWidth > 0
                          ? payloadWidth + TOOLTIP_HORIZONTAL_CHROME_PX
                          : undefined;

                      // Base UI passes full React DOM div props; several names overlap
                      // Framer Motion’s gesture/animation API with incompatible typings.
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
                            payloadWidth != null
                              ? { width: popupWidth }
                              : undefined
                          }
                          initial={false}
                          transition={SIZE_TRANSITION}
                        />
                      );
                    }}
                  >
                    <TooltipPrimitive.Viewport
                      className={tooltipViewportClassName}
                      data-slot="dynamic-tooltip-viewport"
                    >
                      <div className="whitespace-normal break-words">
                        <DynamicTooltipLabel
                          payloadFromRoot={
                            payload as DynamicTooltipPayload | undefined
                          }
                        />
                      </div>
                    </TooltipPrimitive.Viewport>
                  </TooltipPrimitive.Popup>
                </TooltipPrimitive.Positioner>
              </TooltipPrimitive.Portal>
            );
          }}
        </Tooltip>
        {props.children}
      </DynamicTooltipContext.Provider>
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
  const widthMeasureRef = useRef<HTMLSpanElement | null>(null);
  const [measuredWidth, setMeasuredWidth] = useState<number | undefined>(
    undefined
  );
  const { label, disabled, className, render, closeDelay, ...rest } = props;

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
        aria-hidden
        className="pointer-events-none fixed -z-10 m-0 block w-max whitespace-nowrap [font-family:inherit] text-xs font-normal leading-normal [inset-block-start:0] [inset-inline-start:-10000px]"
        hidden={disabled}
        style={{ visibility: 'hidden' }}
      >
        {label}
      </span>
      <TooltipPrimitive.Trigger
        className={className}
        closeDelay={closeDelay ?? DEFAULT_TOOLTIP_CLOSE_MS}
        data-slot="dynamic-tooltip-trigger"
        delay={0}
        disabled={disabled}
        handle={dynamicTooltipHandleContext}
        payload={
          { label, width: measuredWidth } satisfies DynamicTooltipPayload
        }
        render={render}
        {...rest}
      />
    </>
  );
}
