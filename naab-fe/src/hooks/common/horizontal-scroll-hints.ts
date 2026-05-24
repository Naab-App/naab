import type { RefObject } from 'react';
import {
  shouldHideScrollHints,
  useScrollHints
} from '@/hooks/common/scroll-hints';
import {
  SCROLL_EDGE_EPSILON,
  getMaxScrollLeft,
  getNormalizedScrollLeft
} from '@/utils/common/rtl-scroll';

const HIDDEN = { showLeft: false, showRight: false };

export function useHorizontalScrollHints(
  containerRef: RefObject<HTMLElement | null>
) {
  return useScrollHints(containerRef, {
    emptyState: HIDDEN,
    getNextState(container) {
      const maxScrollLeft = getMaxScrollLeft(container);
      if (shouldHideScrollHints(maxScrollLeft)) return HIDDEN;

      const scrollLeft = getNormalizedScrollLeft(container);

      return {
        showLeft: scrollLeft > SCROLL_EDGE_EPSILON,
        showRight: scrollLeft < maxScrollLeft - SCROLL_EDGE_EPSILON
      };
    },
    areEqual(a, b) {
      return a.showLeft === b.showLeft && a.showRight === b.showRight;
    }
  });
}
