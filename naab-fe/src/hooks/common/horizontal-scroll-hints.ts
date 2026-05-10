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

const EMPTY_HORIZONTAL_SCROLL_HINTS: HorizontalScrollHints = {
  showLeft: false,
  showRight: false
};

const HORIZONTAL_SCROLL_HINTS_OPTIONS = {
  emptyState: EMPTY_HORIZONTAL_SCROLL_HINTS,
  getNextState: (container: HTMLElement): HorizontalScrollHints => {
    const maxScrollLeft = getMaxScrollLeft(container);
    if (shouldHideScrollHints(maxScrollLeft)) {
      return EMPTY_HORIZONTAL_SCROLL_HINTS;
    }

    const normalizedScrollLeft = Math.min(
      maxScrollLeft,
      Math.max(0, getNormalizedScrollLeft(container))
    );

    return {
      showLeft: normalizedScrollLeft > SCROLL_EDGE_EPSILON,
      showRight: normalizedScrollLeft < maxScrollLeft - SCROLL_EDGE_EPSILON
    };
  },
  areEqual: (
    current: HorizontalScrollHints,
    next: HorizontalScrollHints
  ): boolean =>
    current.showLeft === next.showLeft && current.showRight === next.showRight
};

export function useHorizontalScrollHints(
  containerRef: RefObject<HTMLElement | null>
): HorizontalScrollHints {
  return useScrollHints(containerRef, HORIZONTAL_SCROLL_HINTS_OPTIONS);
}
