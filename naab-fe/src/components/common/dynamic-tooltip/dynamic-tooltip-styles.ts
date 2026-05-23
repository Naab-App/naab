import { cva } from 'class-variance-authority';

export const SIZE_TRANSITION = {
  type: 'spring',
  bounce: 0,
  duration: 0.25
} as const;

export const TEXT_TRANSITION = { duration: 0.16, ease: 'easeOut' } as const;

export const POSITION_TRANSITION = {
  duration: 0.22,
  ease: [0.22, 1, 0.36, 1] as [number, number, number, number]
} as const;

export const DEFAULT_TOOLTIP_CLOSE_MS = 150;
export const DEFAULT_TOOLTIP_OPEN_MS = 0;
export const DEFAULT_COLLISION_PADDING = 16;
export const TOOLTIP_HORIZONTAL_CHROME_PX = 18;
export const TOOLTIP_VERTICAL_CHROME_PX = 8;
export const DEFAULT_LABEL_WIDTH_PX = 48;
export const DEFAULT_LABEL_HEIGHT_PX = 16;
export const TEXT_MOTION_OFFSET_PX = 8;

interface TextMotionCustom {
  axis: 'x' | 'y';
  offset: number;
}

export const TEXT_MOTION_VARIANTS = {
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

export const tooltipPopupVariants = cva(
  'fixed z-[70] flex origin-(--transform-origin) overflow-hidden text-balance rounded-md border bg-clip-padding text-xs shadow-black/5 shadow-md transition-[scale,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] before:pointer-events-none before:absolute before:inset-0 before:rounded-[calc(var(--radius-md)-1px)] before:shadow-[0_1px_--theme(--color-black/4%)] data-ending-style:scale-98 data-starting-style:scale-98 data-ending-style:opacity-0 data-starting-style:opacity-0',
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

export const tooltipContentClassName =
  'relative size-full overflow-clip px-(--viewport-inline-padding) py-1 [--viewport-inline-padding:--spacing(2)]';

export const tooltipMeasureSpanClassName =
  'pointer-events-none fixed -z-10 m-0 block w-max whitespace-nowrap [font-family:inherit] text-xs font-normal leading-normal [inset-block-start:0] [inset-inline-start:-10000px]';
