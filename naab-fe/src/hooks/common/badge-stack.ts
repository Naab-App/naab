import { useCallback, useMemo, useState } from 'react';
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

  const cycle = useCallback(() => {
    if (!hasMultiple) return;
    setActiveIndex((i) => (i + 1) % itemCount);
  }, [hasMultiple, itemCount]);

  return useMemo(() => {
    const safeIndex = Math.min(activeIndex, Math.max(0, itemCount - 1));

    return {
      activeIndex: safeIndex,
      activeBadge: props.items[safeIndex],
      cycle,
      hasMultiple,
      total: itemCount
    };
  }, [activeIndex, cycle, hasMultiple, itemCount, props.items]);
}
