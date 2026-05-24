import { type RefObject, useCallback, useEffect, useState } from 'react';
import {
  SCROLL_EDGE_EPSILON,
  getMaxScrollLeft,
  getNormalizedScrollLeft,
  getRawScrollLeft
} from '@/utils/common/rtl-scroll';

type ScrollDirection = 'previous' | 'next';

interface HorizontalCardStepScroll {
  scrollToPreviousCard: () => void;
  scrollToNextCard: () => void;
  hideLeftHint: boolean;
  hideRightHint: boolean;
}

type BoundaryHide = Pick<
  HorizontalCardStepScroll,
  'hideLeftHint' | 'hideRightHint'
>;

const NO_HIDE: BoundaryHide = { hideLeftHint: false, hideRightHint: false };

const boundaryEqual = (a: BoundaryHide, b: BoundaryHide) =>
  a.hideLeftHint === b.hideLeftHint && a.hideRightHint === b.hideRightHint;

function clampScroll(container: HTMLElement): number {
  const max = getMaxScrollLeft(container);

  return max <= SCROLL_EDGE_EPSILON
    ? 0
    : Math.min(max, Math.max(0, getNormalizedScrollLeft(container)));
}

function getCardStepDistance(container: HTMLElement): number {
  const offsets = Array.from(container.children)
    .filter((child): child is HTMLElement => child instanceof HTMLElement)
    .map((child) => child.offsetLeft)
    .sort((a, b) => a - b);

  let minGap = Number.POSITIVE_INFINITY;
  for (let index = 1; index < offsets.length; index += 1) {
    const gap = offsets[index]! - offsets[index - 1]!;
    if (gap > SCROLL_EDGE_EPSILON) minGap = Math.min(minGap, gap);
  }
  if (Number.isFinite(minGap)) return minGap;

  const firstCard = container.children[0];

  return firstCard instanceof HTMLElement
    ? firstCard.offsetWidth
    : container.clientWidth;
}

export function useHorizontalCardStepScroll(
  containerRef: RefObject<HTMLElement | null>
): HorizontalCardStepScroll {
  const [pendingHide, setPendingHide] = useState(NO_HIDE);

  const scrollToAdjacentCard = useCallback(
    (direction: ScrollDirection) => {
      const container = containerRef.current;
      if (!container) return;

      const maxScrollLeft = getMaxScrollLeft(container);
      if (maxScrollLeft <= SCROLL_EDGE_EPSILON) return;

      const current = clampScroll(container);
      const step = getCardStepDistance(container);
      const target = Math.min(
        maxScrollLeft,
        Math.max(0, current + (direction === 'next' ? step : -step))
      );

      setPendingHide((prev) => {
        const next: BoundaryHide = {
          hideLeftHint:
            direction === 'previous' && target <= SCROLL_EDGE_EPSILON,
          hideRightHint:
            direction === 'next' &&
            target >= maxScrollLeft - SCROLL_EDGE_EPSILON
        };

        return boundaryEqual(prev, next) ? prev : next;
      });

      if (Math.abs(target - current) <= SCROLL_EDGE_EPSILON) return;

      container.scrollTo({
        left: getRawScrollLeft(container, target),
        behavior: 'smooth'
      });
    },
    [containerRef]
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const clearHide = () => {
      setPendingHide((prev) =>
        prev.hideLeftHint || prev.hideRightHint ? NO_HIDE : prev
      );
    };

    const onScroll = () => {
      const maxScrollLeft = getMaxScrollLeft(container);
      if (maxScrollLeft <= SCROLL_EDGE_EPSILON) {
        clearHide();

        return;
      }

      const normalized = clampScroll(container);
      setPendingHide((prev) => {
        const next: BoundaryHide = {
          hideLeftHint: prev.hideLeftHint && normalized > SCROLL_EDGE_EPSILON,
          hideRightHint:
            prev.hideRightHint &&
            normalized < maxScrollLeft - SCROLL_EDGE_EPSILON
        };

        return boundaryEqual(prev, next) ? prev : next;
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

  const scrollToPreviousCard = useCallback(
    () => scrollToAdjacentCard('previous'),
    [scrollToAdjacentCard]
  );
  const scrollToNextCard = useCallback(
    () => scrollToAdjacentCard('next'),
    [scrollToAdjacentCard]
  );

  return { scrollToPreviousCard, scrollToNextCard, ...pendingHide };
}
