import { useCallback, useEffect, useState } from 'react';

import type { BadgeProps } from '@/components/ui/badge';

export interface BadgeStackItem {
  key: string;
  variant: NonNullable<BadgeProps['variant']>;
  label: string;
}

interface UseBadgeStackParams {
  items: BadgeStackItem[];
}

export type BadgeStackHook = ReturnType<typeof useBadgeStack>;

export function useBadgeStack(params: UseBadgeStackParams) {
  const [activeIndex, setActiveIndex] = useState(0);
  const itemCount = params.items.length;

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
    activeBadge: params.items[safeIndex],
    nextBadge: params.items[nextIndex],
    cycle,
    handleKeyDown,
    hasMultiple: itemCount > 1,
    total: itemCount
  };
}
