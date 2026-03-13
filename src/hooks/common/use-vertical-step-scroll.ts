import { type RefObject, useCallback, useEffect, useState } from 'react';

const SCROLL_EDGE_EPSILON = 2;

type ScrollDirection = 'up' | 'down';

interface VerticalStepScroll {
  scrollUp: () => void;
  scrollDown: () => void;
  hideTopHint: boolean;
  hideBottomHint: boolean;
}

function getItemStepDistance(container: HTMLElement): number {
  const itemOffsets = Array.from(container.children)
    .filter((child): child is HTMLElement => child instanceof HTMLElement)
    .map((child) => child.offsetTop)
    .sort((a, b) => a - b);
  let minDistance = Number.POSITIVE_INFINITY;

  for (let index = 1; index < itemOffsets.length; index += 1) {
    const distance = itemOffsets[index] - itemOffsets[index - 1];
    if (distance > SCROLL_EDGE_EPSILON) {
      minDistance = Math.min(minDistance, distance);
    }
  }

  if (Number.isFinite(minDistance)) return minDistance;

  const firstItem = container.children[0];
  if (firstItem instanceof HTMLElement) {
    return firstItem.offsetHeight;
  }

  return container.clientHeight;
}

export function useVerticalStepScroll(
  containerRef: RefObject<HTMLElement | null>
): VerticalStepScroll {
  const [pendingBoundaryHide, setPendingBoundaryHide] = useState({
    hideTopHint: false,
    hideBottomHint: false
  });

  const clearPendingBoundaryHide = useCallback(() => {
    setPendingBoundaryHide((prev) =>
      prev.hideTopHint || prev.hideBottomHint
        ? { hideTopHint: false, hideBottomHint: false }
        : prev
    );
  }, []);

  const scrollToDirection = useCallback(
    (direction: ScrollDirection) => {
      const container = containerRef.current;
      if (!container) return;

      const maxScrollTop = Math.max(
        0,
        container.scrollHeight - container.clientHeight
      );
      if (maxScrollTop <= SCROLL_EDGE_EPSILON) return;

      const currentScrollTop = container.scrollTop;
      const stepDistance = getItemStepDistance(container);
      const unclampedTarget =
        direction === 'down'
          ? currentScrollTop + stepDistance
          : currentScrollTop - stepDistance;
      const targetOffset = Math.min(maxScrollTop, Math.max(0, unclampedTarget));
      const nextPendingHide = {
        hideTopHint:
          direction === 'up' && targetOffset <= SCROLL_EDGE_EPSILON,
        hideBottomHint:
          direction === 'down' &&
          targetOffset >= maxScrollTop - SCROLL_EDGE_EPSILON
      };
      setPendingBoundaryHide((prev) =>
        prev.hideTopHint === nextPendingHide.hideTopHint &&
        prev.hideBottomHint === nextPendingHide.hideBottomHint
          ? prev
          : nextPendingHide
      );
      if (
        Math.abs(targetOffset - currentScrollTop) <= SCROLL_EDGE_EPSILON
      ) {
        return;
      }

      container.scrollTo({
        top: targetOffset,
        behavior: 'smooth'
      });
    },
    [containerRef]
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleScroll = () => {
      const maxScrollTop = Math.max(
        0,
        container.scrollHeight - container.clientHeight
      );
      if (maxScrollTop <= SCROLL_EDGE_EPSILON) {
        clearPendingBoundaryHide();

        return;
      }

      const scrollTop = container.scrollTop;
      setPendingBoundaryHide((prev) => {
        const nextState = {
          hideTopHint:
            prev.hideTopHint && scrollTop > SCROLL_EDGE_EPSILON,
          hideBottomHint:
            prev.hideBottomHint &&
            scrollTop < maxScrollTop - SCROLL_EDGE_EPSILON
        };

        return prev.hideTopHint === nextState.hideTopHint &&
          prev.hideBottomHint === nextState.hideBottomHint
          ? prev
          : nextState;
      });
    };
    const handlePointerInteraction = () => {
      clearPendingBoundaryHide();
    };

    container.addEventListener('scroll', handleScroll, { passive: true });
    container.addEventListener('wheel', handlePointerInteraction, {
      passive: true
    });
    container.addEventListener('touchstart', handlePointerInteraction, {
      passive: true
    });
    container.addEventListener('pointerdown', handlePointerInteraction);

    return () => {
      container.removeEventListener('scroll', handleScroll);
      container.removeEventListener('wheel', handlePointerInteraction);
      container.removeEventListener('touchstart', handlePointerInteraction);
      container.removeEventListener('pointerdown', handlePointerInteraction);
    };
  }, [clearPendingBoundaryHide, containerRef]);

  const scrollUp = useCallback(() => {
    scrollToDirection('up');
  }, [scrollToDirection]);

  const scrollDown = useCallback(() => {
    scrollToDirection('down');
  }, [scrollToDirection]);

  return {
    scrollUp,
    scrollDown,
    hideTopHint: pendingBoundaryHide.hideTopHint,
    hideBottomHint: pendingBoundaryHide.hideBottomHint
  };
}
