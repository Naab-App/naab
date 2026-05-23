import { type RefObject, useCallback, useEffect, useState } from 'react';
import {
  SCROLL_EDGE_EPSILON,
  getMaxScrollLeft,
  getNormalizedScrollLeft,
  getRawScrollLeft
} from '@/utils/common/rtl-scroll';

type ScrollDirection = 'previous' | 'next';

interface BoundaryHide {
  hideLeftHint: boolean;
  hideRightHint: boolean;
}

const NO_HIDE: BoundaryHide = { hideLeftHint: false, hideRightHint: false };

const hidesEqual = (a: BoundaryHide, b: BoundaryHide) =>
  a.hideLeftHint === b.hideLeftHint && a.hideRightHint === b.hideRightHint;

function clampNormalizedScrollLeft(container: HTMLElement): number {
  const maxScrollLeft = getMaxScrollLeft(container);

  return maxScrollLeft <= SCROLL_EDGE_EPSILON
    ? 0
    : Math.min(maxScrollLeft, Math.max(0, getNormalizedScrollLeft(container)));
}

function getCardStepDistance(container: HTMLElement): number {
  const offsets = [...container.children]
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
) {
  const [pendingHide, setPendingHide] = useState(NO_HIDE);

  const resetHide = useCallback(() => {
    setPendingHide((prev) =>
      prev.hideLeftHint || prev.hideRightHint ? NO_HIDE : prev
    );
  }, []);

  const scrollToAdjacentCard = useCallback(
    (direction: ScrollDirection) => {
      const container = containerRef.current;
      if (!container) return;

      const maxScrollLeft = getMaxScrollLeft(container);
      if (maxScrollLeft <= SCROLL_EDGE_EPSILON) return;

      const current = clampNormalizedScrollLeft(container);
      const step = getCardStepDistance(container);
      const targetOffset = Math.min(
        maxScrollLeft,
        Math.max(0, current + (direction === 'next' ? step : -step))
      );

      setPendingHide((prev) => {
        const next: BoundaryHide = {
          hideLeftHint:
            direction === 'previous' && targetOffset <= SCROLL_EDGE_EPSILON,
          hideRightHint:
            direction === 'next' &&
            targetOffset >= maxScrollLeft - SCROLL_EDGE_EPSILON
        };

        return hidesEqual(prev, next) ? prev : next;
      });

      if (Math.abs(targetOffset - current) <= SCROLL_EDGE_EPSILON) return;

      container.scrollTo({
        left: getRawScrollLeft(container, targetOffset),
        behavior: 'smooth'
      });
    },
    [containerRef]
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const onScroll = () => {
      const maxScrollLeft = getMaxScrollLeft(container);
      if (maxScrollLeft <= SCROLL_EDGE_EPSILON) {
        resetHide();

        return;
      }

      const normalized = clampNormalizedScrollLeft(container);
      setPendingHide((prev) => {
        const next: BoundaryHide = {
          hideLeftHint: prev.hideLeftHint && normalized > SCROLL_EDGE_EPSILON,
          hideRightHint:
            prev.hideRightHint &&
            normalized < maxScrollLeft - SCROLL_EDGE_EPSILON
        };

        return hidesEqual(prev, next) ? prev : next;
      });
    };

    container.addEventListener('scroll', onScroll, { passive: true });
    container.addEventListener('wheel', resetHide, { passive: true });
    container.addEventListener('touchstart', resetHide, { passive: true });
    container.addEventListener('pointerdown', resetHide);

    return () => {
      container.removeEventListener('scroll', onScroll);
      container.removeEventListener('wheel', resetHide);
      container.removeEventListener('touchstart', resetHide);
      container.removeEventListener('pointerdown', resetHide);
    };
  }, [resetHide, containerRef]);

  const scrollToPreviousCard = useCallback(
    () => scrollToAdjacentCard('previous'),
    [scrollToAdjacentCard]
  );
  const scrollToNextCard = useCallback(
    () => scrollToAdjacentCard('next'),
    [scrollToAdjacentCard]
  );

  return {
    scrollToPreviousCard,
    scrollToNextCard,
    hideLeftHint: pendingHide.hideLeftHint,
    hideRightHint: pendingHide.hideRightHint
  };
}
