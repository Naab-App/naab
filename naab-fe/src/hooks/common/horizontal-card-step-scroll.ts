import {
  type Dispatch,
  type RefObject,
  type SetStateAction,
  useCallback,
  useEffect,
  useState
} from 'react';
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

interface HorizontalCardStepScroll extends BoundaryHide {
  scrollToPreviousCard: () => void;
  scrollToNextCard: () => void;
}

const NO_BOUNDARY_HIDE: BoundaryHide = {
  hideLeftHint: false,
  hideRightHint: false
};

const boundaryHideEqual = (a: BoundaryHide, b: BoundaryHide) =>
  a.hideLeftHint === b.hideLeftHint && a.hideRightHint === b.hideRightHint;

const commitBoundaryHide = (
  set: Dispatch<SetStateAction<BoundaryHide>>,
  next: BoundaryHide
) => set((prev) => (boundaryHideEqual(prev, next) ? prev : next));

function getCardStepDistance(container: HTMLElement): number {
  const offsets = Array.from(container.children, (child) =>
    child instanceof HTMLElement ? child.offsetLeft : null
  )
    .filter((value): value is number => value !== null)
    .sort((a, b) => a - b);

  let minDistance = Number.POSITIVE_INFINITY;
  for (let index = 1; index < offsets.length; index += 1) {
    const gap = offsets[index]! - offsets[index - 1]!;
    if (gap > SCROLL_EDGE_EPSILON) minDistance = Math.min(minDistance, gap);
  }
  if (Number.isFinite(minDistance)) return minDistance;

  const firstCard = container.children[0];

  return firstCard instanceof HTMLElement
    ? firstCard.offsetWidth
    : container.clientWidth;
}

function clampNormalizedScrollLeft(container: HTMLElement): number {
  const maxScrollLeft = getMaxScrollLeft(container);

  return maxScrollLeft <= SCROLL_EDGE_EPSILON
    ? 0
    : Math.min(maxScrollLeft, Math.max(0, getNormalizedScrollLeft(container)));
}

export function useHorizontalCardStepScroll(
  containerRef: RefObject<HTMLElement | null>
): HorizontalCardStepScroll {
  const [pendingBoundaryHide, setPendingBoundaryHide] =
    useState<BoundaryHide>(NO_BOUNDARY_HIDE);

  const clearPendingBoundaryHide = useCallback(() => {
    setPendingBoundaryHide((prev) =>
      prev.hideLeftHint || prev.hideRightHint ? NO_BOUNDARY_HIDE : prev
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

      commitBoundaryHide(setPendingBoundaryHide, {
        hideLeftHint:
          direction === 'previous' && targetOffset <= SCROLL_EDGE_EPSILON,
        hideRightHint:
          direction === 'next' &&
          targetOffset >= maxScrollLeft - SCROLL_EDGE_EPSILON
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

    const handleScroll = () => {
      const maxScrollLeft = getMaxScrollLeft(container);
      if (maxScrollLeft <= SCROLL_EDGE_EPSILON) {
        clearPendingBoundaryHide();

        return;
      }

      const normalized = clampNormalizedScrollLeft(container);
      setPendingBoundaryHide((prev) => {
        const next: BoundaryHide = {
          hideLeftHint: prev.hideLeftHint && normalized > SCROLL_EDGE_EPSILON,
          hideRightHint:
            prev.hideRightHint &&
            normalized < maxScrollLeft - SCROLL_EDGE_EPSILON
        };

        return boundaryHideEqual(prev, next) ? prev : next;
      });
    };

    const onPointer = clearPendingBoundaryHide;
    const passiveListeners: Array<[string, typeof onPointer]> = [
      ['scroll', handleScroll],
      ['wheel', onPointer],
      ['touchstart', onPointer]
    ];

    for (const [type, handler] of passiveListeners) {
      container.addEventListener(type, handler, { passive: true });
    }
    container.addEventListener('pointerdown', onPointer);

    return () => {
      for (const [type, handler] of passiveListeners) {
        container.removeEventListener(type, handler);
      }
      container.removeEventListener('pointerdown', onPointer);
    };
  }, [clearPendingBoundaryHide, containerRef]);

  const scrollToPreviousCard = useCallback(
    () => scrollToAdjacentCard('previous'),
    [scrollToAdjacentCard]
  );
  const scrollToNextCard = useCallback(
    () => scrollToAdjacentCard('next'),
    [scrollToAdjacentCard]
  );

  return { scrollToPreviousCard, scrollToNextCard, ...pendingBoundaryHide };
}
