import type { RefObject } from 'react';
import {
  shouldHideScrollHints,
  useScrollHints
} from '@/hooks/common/scroll-hints';

const SCROLL_EDGE_EPSILON = 2;

interface VerticalScrollHints {
  showTop: boolean;
  showBottom: boolean;
}

const EMPTY_VERTICAL_SCROLL_HINTS: VerticalScrollHints = {
  showTop: false,
  showBottom: false
};

const VERTICAL_SCROLL_HINTS_OPTIONS = {
  emptyState: EMPTY_VERTICAL_SCROLL_HINTS,
  getNextState: (container: HTMLElement): VerticalScrollHints => {
    const maxScrollTop = Math.max(
      0,
      container.scrollHeight - container.clientHeight
    );
    if (shouldHideScrollHints(maxScrollTop)) {
      return EMPTY_VERTICAL_SCROLL_HINTS;
    }

    const scrollTop = container.scrollTop;

    return {
      showTop: scrollTop > SCROLL_EDGE_EPSILON,
      showBottom: scrollTop < maxScrollTop - SCROLL_EDGE_EPSILON
    };
  },
  areEqual: (
    current: VerticalScrollHints,
    next: VerticalScrollHints
  ): boolean =>
    current.showTop === next.showTop && current.showBottom === next.showBottom
};

export function useVerticalScrollHints(
  containerRef: RefObject<HTMLElement | null>
): VerticalScrollHints {
  return useScrollHints(containerRef, VERTICAL_SCROLL_HINTS_OPTIONS);
}
