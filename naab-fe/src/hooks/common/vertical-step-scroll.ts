import { type RefObject, useCallback, useEffect, useState } from 'react';

const SCROLL_EDGE_EPSILON = 2;

type ScrollDirection = 'up' | 'down';

interface VerticalStepScroll {
  scrollUp: () => void;
  scrollDown: () => void;
  hideTopHint: boolean;
  hideBottomHint: boolean;
}

type BoundaryHide = Pick<VerticalStepScroll, 'hideTopHint' | 'hideBottomHint'>;

const CLEARED_BOUNDARY_HIDE: BoundaryHide = {
  hideTopHint: false,
  hideBottomHint: false
};

const maxScrollTop = (container: HTMLElement) =>
  Math.max(0, container.scrollHeight - container.clientHeight);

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

function updateBoundaryHide(
  setBoundaryHide: (update: (previous: BoundaryHide) => BoundaryHide) => void,
  deriveNext: (previous: BoundaryHide) => BoundaryHide
) {
  setBoundaryHide((previous) => {
    const next = deriveNext(previous);

    return previous.hideTopHint === next.hideTopHint &&
      previous.hideBottomHint === next.hideBottomHint
      ? previous
      : next;
  });
}

export function useVerticalStepScroll(
  containerRef: RefObject<HTMLElement | null>
): VerticalStepScroll {
  const [boundaryHide, setBoundaryHide] = useState(CLEARED_BOUNDARY_HIDE);

  const clearBoundaryHide = useCallback(
    () =>
      setBoundaryHide((previous) =>
        previous.hideTopHint || previous.hideBottomHint
          ? CLEARED_BOUNDARY_HIDE
          : previous
      ),
    []
  );

  const scrollToDirection = useCallback(
    (direction: ScrollDirection) => {
      const container = containerRef.current;
      if (!container) return;

      const max = maxScrollTop(container);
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
      updateBoundaryHide(setBoundaryHide, () => ({
        hideTopHint: direction === 'up' && targetOffset <= SCROLL_EDGE_EPSILON,
        hideBottomHint:
          direction === 'down' && targetOffset >= max - SCROLL_EDGE_EPSILON
      }));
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

    const handleScroll = () => {
      const max = maxScrollTop(container);
      if (max <= SCROLL_EDGE_EPSILON) {
        clearBoundaryHide();

        return;
      }

      const scrollTop = container.scrollTop;
      updateBoundaryHide(setBoundaryHide, (previous) => ({
        hideTopHint: previous.hideTopHint && scrollTop > SCROLL_EDGE_EPSILON,
        hideBottomHint:
          previous.hideBottomHint && scrollTop < max - SCROLL_EDGE_EPSILON
      }));
    };
    const handlePointerInteraction = clearBoundaryHide;
    const passiveListener = { passive: true } as const;

    container.addEventListener('scroll', handleScroll, passiveListener);
    for (const eventType of ['wheel', 'touchstart'] as const) {
      container.addEventListener(
        eventType,
        handlePointerInteraction,
        passiveListener
      );
    }
    container.addEventListener('pointerdown', handlePointerInteraction);

    return () => {
      container.removeEventListener('scroll', handleScroll);
      for (const eventType of ['wheel', 'touchstart'] as const) {
        container.removeEventListener(eventType, handlePointerInteraction);
      }
      container.removeEventListener('pointerdown', handlePointerInteraction);
    };
  }, [clearBoundaryHide, containerRef]);

  return {
    scrollUp: useCallback(() => scrollToDirection('up'), [scrollToDirection]),
    scrollDown: useCallback(
      () => scrollToDirection('down'),
      [scrollToDirection]
    ),
    ...boundaryHide
  };
}
