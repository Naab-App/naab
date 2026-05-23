import type { RefObject } from 'react';
import {
  shouldHideScrollHints,
  useScrollHints
} from '@/hooks/common/scroll-hints';
import {
  SCROLL_EDGE_EPSILON,
  getClampedNormalizedScrollLeft,
  getMaxScrollLeft
} from '@/utils/common/rtl-scroll';

interface HorizontalScrollHints {
  showLeft: boolean;
  showRight: boolean;
}

const EMPTY: HorizontalScrollHints = { showLeft: false, showRight: false };

export function useHorizontalScrollHints(
  containerRef: RefObject<HTMLElement | null>
): HorizontalScrollHints {
  return useScrollHints(containerRef, {
    emptyState: EMPTY,
    getNextState: (container) => {
      const maxScrollLeft = getMaxScrollLeft(container);
      if (shouldHideScrollHints(maxScrollLeft)) return EMPTY;
      const scrollLeft = getClampedNormalizedScrollLeft(container);

      return {
        showLeft: scrollLeft > SCROLL_EDGE_EPSILON,
        showRight: scrollLeft < maxScrollLeft - SCROLL_EDGE_EPSILON
      };
    },
    areEqual: (a, b) => a.showLeft === b.showLeft && a.showRight === b.showRight
  });
}
