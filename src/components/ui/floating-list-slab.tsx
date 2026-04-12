'use client';

import { AnimatePresence, motion } from 'motion/react';
import { cn } from '@/utils/common/cn';

export type FloatingSlabVariant = 'default' | 'destructive' | 'error';

export interface FloatingSlabLayout {
  top: number;
  height: number;
  insetInlineStart: number;
  width: number;
}

export interface FloatingSlabState {
  layout: FloatingSlabLayout;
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

export function getFloatingSlabLayout(
  itemEl: HTMLElement,
  containerEl: HTMLElement
): FloatingSlabLayout {
  const style = getComputedStyle(containerEl);
  const padStart = parseFloat(style.paddingInlineStart) || 0;
  const padEnd = parseFloat(style.paddingInlineEnd) || 0;
  const innerWidth = containerEl.clientWidth - padStart - padEnd;

  const itemRect = itemEl.getBoundingClientRect();
  const containerRect = containerEl.getBoundingClientRect();

  const top = itemRect.top - containerRect.top + containerEl.scrollTop;
  const height = itemRect.height;

  return {
    top: Math.round(top),
    height: Math.round(height),
    insetInlineStart: Math.round(padStart),
    width: Math.max(0, Math.round(innerWidth))
  };
}

function slabBackgroundClass(variant: FloatingSlabVariant | undefined): string {
  switch (variant ?? 'default') {
    case 'destructive':
      return 'bg-destructive/10';
    case 'error':
      return 'bg-error/10';
    default:
      return 'bg-secondary';
  }
}

export function isSlabOverItem(
  slab: FloatingSlabState | null | undefined,
  itemKey: string
): boolean {
  if (slab == null) return false;

  return String(slab.itemKey) === String(itemKey);
}

interface FloatingListSlabLayerProps {
  slab: FloatingSlabState | null;
  show: boolean;
  motionKey: string;
  roundedClassName?: string;
}

export function FloatingListSlabLayer(props: FloatingListSlabLayerProps) {
  const { slab, show, motionKey, roundedClassName = 'rounded-sm' } = props;

  return (
    <AnimatePresence>
      {slab != null && show ? (
        <motion.div
          key={motionKey}
          className={cn(
            'pointer-events-none absolute z-[1] transition-colors duration-200',
            roundedClassName,
            slabBackgroundClass(slab.variant)
          )}
          style={{
            insetInlineStart: slab.layout.insetInlineStart,
            width: slab.layout.width
          }}
          initial={false}
          animate={{
            top: slab.layout.top,
            height: slab.layout.height,
            opacity: 1
          }}
          exit={{ opacity: 0 }}
          transition={
            slab.instantTransition
              ? { duration: 0, ease: 'linear' }
              : SLAB_SPRING
          }
        />
      ) : null}
    </AnimatePresence>
  );
}
