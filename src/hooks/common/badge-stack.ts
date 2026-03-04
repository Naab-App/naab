import { useCallback, useEffect, useState } from 'react';
import type { BadgeProps } from '@/components/ui/badge';

export interface BadgeStackItem {
  key: string;
  variant: NonNullable<BadgeProps['variant']>;
  label: string;
}

interface UseBadgeStackOptions {
  items: BadgeStackItem[];
}

export type BadgeStackHook = ReturnType<typeof useBadgeStack>;

export function useBadgeStack(options: UseBadgeStackOptions) {
  const [activeIndex, setActiveIndex] = useState(0);
  const itemCount = options.items.length;

  useEffect(() => {
    setActiveIndex(0);
  }, []);

  const cycle = useCallback(() => {
    if (itemCount <= 1) return;
    setActiveIndex((prev) => (prev + 1) % itemCount);
  }, [itemCount]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (itemCount <= 1) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        cycle();
      }
    },
    [cycle, itemCount]
  );

  const safeIndex = Math.min(activeIndex, Math.max(0, itemCount - 1));
  const nextIndex = itemCount > 1 ? (safeIndex + 1) % itemCount : safeIndex;

  return {
    activeIndex: safeIndex,
    nextIndex,
    activeBadge: options.items[safeIndex],
    nextBadge: options.items[nextIndex],
    cycle,
    handleKeyDown,
    hasMultiple: itemCount > 1,
    total: itemCount
  };
}
