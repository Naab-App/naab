import { useCallback, useState } from 'react';
import type { BadgeProps } from '@/components/ui/badge';

export interface BadgeStackItem {
  key: string;
  variant: NonNullable<BadgeProps['variant']>;
  label: string;
}

interface BadgeStackPropsHook {
  items: BadgeStackItem[];
}

export function useBadgeStack(props: BadgeStackPropsHook) {
  const [activeIndex, setActiveIndex] = useState(0);
  const itemCount = props.items.length;
  const hasMultiple = itemCount > 1;
  const safeIndex = Math.min(activeIndex, Math.max(0, itemCount - 1));
  const nextIndex = hasMultiple ? (safeIndex + 1) % itemCount : safeIndex;

  const cycle = useCallback(() => {
    if (!hasMultiple) return;
    setActiveIndex((index) => (index + 1) % itemCount);
  }, [hasMultiple, itemCount]);

  return {
    activeIndex: safeIndex,
    nextIndex,
    activeBadge: props.items[safeIndex],
    nextBadge: props.items[nextIndex],
    cycle,
    hasMultiple,
    total: itemCount
  };
}
