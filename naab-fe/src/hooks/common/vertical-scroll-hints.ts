import type { RefObject } from 'react';
import {
  shouldHideScrollHints,
  useScrollHints
} from '@/hooks/common/scroll-hints';
import { SCROLL_EDGE_EPSILON } from '@/utils/common/rtl-scroll';

interface VerticalScrollHints {
  showTop: boolean;
  showBottom: boolean;
}

const EMPTY: VerticalScrollHints = { showTop: false, showBottom: false };

const VERTICAL_SCROLL_HINTS_OPTIONS = {
  emptyState: EMPTY,
  getNextState: (container: HTMLElement): VerticalScrollHints => {
    const maxScrollTop = Math.max(
      0,
      container.scrollHeight - container.clientHeight
    );
    if (shouldHideScrollHints(maxScrollTop)) return EMPTY;

    return {
      showTop: container.scrollTop > SCROLL_EDGE_EPSILON,
      showBottom:
        container.scrollTop < maxScrollTop - SCROLL_EDGE_EPSILON
    };
  },
  areEqual: (a: VerticalScrollHints, b: VerticalScrollHints) =>
    a.showTop === b.showTop && a.showBottom === b.showBottom
};

export function useVerticalScrollHints(
  containerRef: RefObject<HTMLElement | null>
): VerticalScrollHints {
  return useScrollHints(containerRef, VERTICAL_SCROLL_HINTS_OPTIONS);
}
