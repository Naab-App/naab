import { type RefObject, useCallback, useEffect, useState } from 'react';
import { SCROLL_EDGE_EPSILON } from '@/utils/common/rtl-scroll';

type ScrollDirection = 'up' | 'down';

interface BoundaryHide {
  hideTopHint: boolean;
  hideBottomHint: boolean;
}

const NO_HIDE: BoundaryHide = { hideTopHint: false, hideBottomHint: false };

const hidesEqual = (a: BoundaryHide, b: BoundaryHide) =>
  a.hideTopHint === b.hideTopHint && a.hideBottomHint === b.hideBottomHint;

function getMaxScrollTop(container: HTMLElement): number {
  return Math.max(0, container.scrollHeight - container.clientHeight);
}

function getItemStepDistance(container: HTMLElement): number {
  const offsets = [...container.children]
    .filter((child): child is HTMLElement => child instanceof HTMLElement)
    .map((child) => child.offsetTop)
    .sort((a, b) => a - b);

  let minDistance = Number.POSITIVE_INFINITY;
  for (let index = 1; index < offsets.length; index += 1) {
    const distance = offsets[index]! - offsets[index - 1]!;
    if (distance > SCROLL_EDGE_EPSILON) {
      minDistance = Math.min(minDistance, distance);
    }
  }

  if (Number.isFinite(minDistance)) return minDistance;

  const firstItem = container.children[0];

  return firstItem instanceof HTMLElement
    ? firstItem.offsetHeight
    : container.clientHeight;
}

export function useVerticalStepScroll(
  containerRef: RefObject<HTMLElement | null>
) {
  const [pendingHide, setPendingHide] = useState(NO_HIDE);

  const resetHide = useCallback(() => {
    setPendingHide((prev) =>
      prev.hideTopHint || prev.hideBottomHint ? NO_HIDE : prev
    );
  }, []);

  const scrollToDirection = useCallback(
    (direction: ScrollDirection) => {
      const container = containerRef.current;
      if (!container) return;

      const max = getMaxScrollTop(container);
      if (max <= SCROLL_EDGE_EPSILON) return;

      const currentScrollTop = container.scrollTop;
      const stepDistance = getItemStepDistance(container);
      const targetOffset = Math.min(
        max,
        Math.max(
          0,
          currentScrollTop +
            (direction === 'down' ? stepDistance : -stepDistance)
        )
      );

      setPendingHide((prev) => {
        const next: BoundaryHide = {
          hideTopHint: direction === 'up' && targetOffset <= SCROLL_EDGE_EPSILON,
          hideBottomHint:
            direction === 'down' && targetOffset >= max - SCROLL_EDGE_EPSILON
        };

        return hidesEqual(prev, next) ? prev : next;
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

    const onScroll = () => {
      const max = getMaxScrollTop(container);
      if (max <= SCROLL_EDGE_EPSILON) {
        resetHide();

        return;
      }

      const scrollTop = container.scrollTop;
      setPendingHide((prev) => {
        const next: BoundaryHide = {
          hideTopHint: prev.hideTopHint && scrollTop > SCROLL_EDGE_EPSILON,
          hideBottomHint:
            prev.hideBottomHint && scrollTop < max - SCROLL_EDGE_EPSILON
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

  const scrollUp = useCallback(
    () => scrollToDirection('up'),
    [scrollToDirection]
  );
  const scrollDown = useCallback(
    () => scrollToDirection('down'),
    [scrollToDirection]
  );

  return {
    scrollUp,
    scrollDown,
    hideTopHint: pendingHide.hideTopHint,
    hideBottomHint: pendingHide.hideBottomHint
  };
}
