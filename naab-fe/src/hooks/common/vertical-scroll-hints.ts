import type { RefObject } from 'react';
import {
  shouldHideScrollHints,
  useScrollHints
} from '@/hooks/common/scroll-hints';
import { SCROLL_EDGE_EPSILON } from '@/utils/common/rtl-scroll';

const HIDDEN = { showTop: false, showBottom: false };

export function useVerticalScrollHints(
  containerRef: RefObject<HTMLElement | null>
) {
  return useScrollHints(containerRef, {
    emptyState: HIDDEN,
    getNextState(container) {
      const maxScrollTop = Math.max(
        0,
        container.scrollHeight - container.clientHeight
      );
      if (shouldHideScrollHints(maxScrollTop)) return HIDDEN;

      const scrollTop = container.scrollTop;

      return {
        showTop: scrollTop > SCROLL_EDGE_EPSILON,
        showBottom: scrollTop < maxScrollTop - SCROLL_EDGE_EPSILON
      };
    },
    areEqual(a, b) {
      return a.showTop === b.showTop && a.showBottom === b.showBottom;
    }
  });
}
