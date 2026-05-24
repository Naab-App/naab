import { type RefObject, useCallback, useEffect, useState } from 'react';
import { SCROLL_EDGE_EPSILON } from '@/utils/common/rtl-scroll';

type ScrollDirection = 'up' | 'down';

interface VerticalStepScroll {
  scrollUp: () => void;
  scrollDown: () => void;
  hideTopHint: boolean;
  hideBottomHint: boolean;
}

type BoundaryHide = Pick<VerticalStepScroll, 'hideTopHint' | 'hideBottomHint'>;

const NO_HIDE: BoundaryHide = { hideTopHint: false, hideBottomHint: false };

const boundaryEqual = (a: BoundaryHide, b: BoundaryHide) =>
  a.hideTopHint === b.hideTopHint && a.hideBottomHint === b.hideBottomHint;

function getMaxScrollTop(container: HTMLElement): number {
  return Math.max(0, container.scrollHeight - container.clientHeight);
}

function getItemStepDistance(container: HTMLElement): number {
  const offsets = Array.from(container.children)
    .filter((child): child is HTMLElement => child instanceof HTMLElement)
    .map((child) => child.offsetTop)
    .sort((a, b) => a - b);

  let minGap = Number.POSITIVE_INFINITY;
  for (let index = 1; index < offsets.length; index += 1) {
    const gap = offsets[index]! - offsets[index - 1]!;
    if (gap > SCROLL_EDGE_EPSILON) minGap = Math.min(minGap, gap);
  }
  if (Number.isFinite(minGap)) return minGap;

  const firstItem = container.children[0];

  return firstItem instanceof HTMLElement
    ? firstItem.offsetHeight
    : container.clientHeight;
}

export function useVerticalStepScroll(
  containerRef: RefObject<HTMLElement | null>
): VerticalStepScroll {
  const [pendingHide, setPendingHide] = useState(NO_HIDE);

  const scrollToDirection = useCallback(
    (direction: ScrollDirection) => {
      const container = containerRef.current;
      if (!container) return;

      const maxScrollTop = getMaxScrollTop(container);
      if (maxScrollTop <= SCROLL_EDGE_EPSILON) return;

      const currentScrollTop = container.scrollTop;
      const stepDistance = getItemStepDistance(container);
      const targetOffset = Math.min(
        maxScrollTop,
        Math.max(
          0,
          currentScrollTop +
            (direction === 'down' ? stepDistance : -stepDistance)
        )
      );

      setPendingHide((previous) => {
        const next: BoundaryHide = {
          hideTopHint:
            direction === 'up' && targetOffset <= SCROLL_EDGE_EPSILON,
          hideBottomHint:
            direction === 'down' &&
            targetOffset >= maxScrollTop - SCROLL_EDGE_EPSILON
        };

        return boundaryEqual(previous, next) ? previous : next;
      });

      if (Math.abs(targetOffset - currentScrollTop) <= SCROLL_EDGE_EPSILON) {
        return;
      }

      container.scrollTo({ top: targetOffset, behavior: 'smooth' });
    },
    [containerRef]
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const clearHide = () => {
      setPendingHide((previous) =>
        previous.hideTopHint || previous.hideBottomHint ? NO_HIDE : previous
      );
    };

    const onScroll = () => {
      const maxScrollTop = getMaxScrollTop(container);
      if (maxScrollTop <= SCROLL_EDGE_EPSILON) {
        clearHide();

        return;
      }

      const scrollTop = container.scrollTop;
      setPendingHide((previous) => {
        const next: BoundaryHide = {
          hideTopHint:
            previous.hideTopHint && scrollTop > SCROLL_EDGE_EPSILON,
          hideBottomHint:
            previous.hideBottomHint &&
            scrollTop < maxScrollTop - SCROLL_EDGE_EPSILON
        };

        return boundaryEqual(previous, next) ? previous : next;
      });
    };

    container.addEventListener('scroll', onScroll, { passive: true });
    container.addEventListener('wheel', clearHide, { passive: true });
    container.addEventListener('touchstart', clearHide, { passive: true });
    container.addEventListener('pointerdown', clearHide);

    return () => {
      container.removeEventListener('scroll', onScroll);
      container.removeEventListener('wheel', clearHide);
      container.removeEventListener('touchstart', clearHide);
      container.removeEventListener('pointerdown', clearHide);
    };
  }, [containerRef]);

  const scrollUp = useCallback(
    () => scrollToDirection('up'),
    [scrollToDirection]
  );
  const scrollDown = useCallback(
    () => scrollToDirection('down'),
    [scrollToDirection]
  );

  return { scrollUp, scrollDown, ...pendingHide };
}
