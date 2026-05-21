import { useCallback, useMemo, useState } from 'react';
import type { KeyboardEvent } from 'react';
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
  const { items } = props;
  const itemCount = items.length;
  const hasMultiple = itemCount > 1;

  const cycle = useCallback(() => {
    if (!hasMultiple) return;
    setActiveIndex((i) => (i + 1) % itemCount);
  }, [hasMultiple, itemCount]);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (hasMultiple && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        cycle();
      }
    },
    [cycle, hasMultiple]
  );

  return useMemo(() => {
    const safeIndex = Math.min(activeIndex, Math.max(0, itemCount - 1));
    const nextIndex = hasMultiple ? (safeIndex + 1) % itemCount : safeIndex;

    return {
      activeIndex: safeIndex,
      nextIndex,
      activeBadge: items[safeIndex],
      nextBadge: items[nextIndex],
      cycle,
      handleKeyDown,
      hasMultiple,
      total: itemCount
    };
  }, [activeIndex, cycle, handleKeyDown, hasMultiple, itemCount, items]);
}
