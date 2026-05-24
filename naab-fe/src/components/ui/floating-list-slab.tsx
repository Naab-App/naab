'use client';

import { AnimatePresence, motion } from 'motion/react';
import { cn } from '@/utils/common/cn';

export type FloatingSlabVariant = 'default' | 'destructive' | 'error';

export interface FloatingSlabState {
  layout: {
    top: number;
    height: number;
    insetInlineStart: number;
    width: number;
  };
  itemKey: string;
  variant?: FloatingSlabVariant;
  instantTransition?: boolean;
}

const SLAB_SPRING = {
  type: 'spring' as const,
  stiffness: 520,
  damping: 38,
  mass: 0.85,
  opacity: { duration: 0.15 }
};

const SLAB_BACKGROUND_CLASSES = {
  default: 'bg-secondary',
  destructive: 'bg-destructive/10',
  error: 'bg-error/10'
} satisfies Record<FloatingSlabVariant, string>;

export function getFloatingSlabLayout(
  itemEl: HTMLElement,
  containerEl: HTMLElement
): FloatingSlabState['layout'] {
  const style = getComputedStyle(containerEl);
  const padStart = parseFloat(style.paddingInlineStart) || 0;
  const padEnd = parseFloat(style.paddingInlineEnd) || 0;
  const itemRect = itemEl.getBoundingClientRect();
  const containerRect = containerEl.getBoundingClientRect();

  return {
    top: itemRect.top - containerRect.top + containerEl.scrollTop,
    height: itemEl.offsetHeight,
    insetInlineStart: padStart,
    width: Math.max(0, containerEl.clientWidth - padStart - padEnd)
  };
}

export function isSlabOverItem(
  slab: FloatingSlabState | null | undefined,
  itemKey: string
): boolean {
  return slab != null && slab.itemKey === itemKey;
}

interface FloatingListSlabLayerProps {
  slab: FloatingSlabState | null;
  show: boolean;
  motionKey: string;
  roundedClassName?: string;
}

export function FloatingListSlabLayer(props: FloatingListSlabLayerProps) {
  return (
    <AnimatePresence>
      {props.slab != null && props.show ? (
        <motion.div
          key={props.motionKey}
          className={cn(
            'pointer-events-none absolute z-[1] transition-colors duration-200',
            props.roundedClassName ?? 'rounded-sm',
            SLAB_BACKGROUND_CLASSES[props.slab.variant ?? 'default']
          )}
          style={{
            insetInlineStart: props.slab.layout.insetInlineStart,
            width: props.slab.layout.width
          }}
          initial={false}
          animate={{
            top: props.slab.layout.top,
            height: props.slab.layout.height,
            opacity: 1
          }}
          exit={{ opacity: 0 }}
          transition={
            props.slab.instantTransition
              ? { duration: 0, ease: 'linear' }
              : SLAB_SPRING
          }
        />
      ) : null}
    </AnimatePresence>
  );
}
