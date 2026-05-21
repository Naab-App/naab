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

interface HorizontalScrollHints {
  showLeft: boolean;
  showRight: boolean;
}

const EMPTY: HorizontalScrollHints = { showLeft: false, showRight: false };

const HORIZONTAL_SCROLL_HINTS_OPTIONS = {
  emptyState: EMPTY,
  getNextState: (container: HTMLElement): HorizontalScrollHints => {
    const maxScrollLeft = getMaxScrollLeft(container);
    if (shouldHideScrollHints(maxScrollLeft)) return EMPTY;
    const scrollLeft = Math.min(
      maxScrollLeft,
      Math.max(0, getNormalizedScrollLeft(container))
    );

    return {
      showLeft: scrollLeft > SCROLL_EDGE_EPSILON,
      showRight: scrollLeft < maxScrollLeft - SCROLL_EDGE_EPSILON
    };
  },
  areEqual: (a: HorizontalScrollHints, b: HorizontalScrollHints) =>
    a.showLeft === b.showLeft && a.showRight === b.showRight
};

export function useHorizontalScrollHints(
  containerRef: RefObject<HTMLElement | null>
): HorizontalScrollHints {
  return useScrollHints(containerRef, HORIZONTAL_SCROLL_HINTS_OPTIONS);
}
