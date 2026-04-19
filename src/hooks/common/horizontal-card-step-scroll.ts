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

function getCardStepDistance(container: HTMLElement): number {
  const cardOffsets = Array.from(container.children)
    .filter((child): child is HTMLElement => child instanceof HTMLElement)
    .map((child) => child.offsetLeft)
    .sort((a, b) => a - b);
  let minDistance = Number.POSITIVE_INFINITY;

  for (let index = 1; index < cardOffsets.length; index += 1) {
    const distance = cardOffsets[index] - cardOffsets[index - 1];
    if (distance > SCROLL_EDGE_EPSILON) {
      minDistance = Math.min(minDistance, distance);
    }
  }

  if (Number.isFinite(minDistance)) return minDistance;

  const firstCardElement = container.children[0];
  if (firstCardElement instanceof HTMLElement) {
    return firstCardElement.offsetWidth;
  }

  return container.clientWidth;
}

export function useHorizontalCardStepScroll(
  containerRef: RefObject<HTMLElement | null>
): HorizontalCardStepScroll {
  const [pendingBoundaryHide, setPendingBoundaryHide] = useState({
    hideLeftHint: false,
    hideRightHint: false
  });

  const clearPendingBoundaryHide = useCallback(() => {
    setPendingBoundaryHide((previousState) =>
      previousState.hideLeftHint || previousState.hideRightHint
        ? { hideLeftHint: false, hideRightHint: false }
        : previousState
    );
  }, []);

  const scrollToAdjacentCard = useCallback(
    (direction: ScrollDirection) => {
      const container = containerRef.current;
      if (!container) return;

      const maxScrollLeft = getMaxScrollLeft(container);
      if (maxScrollLeft <= SCROLL_EDGE_EPSILON) return;

      const normalizedScrollLeft = Math.min(
        maxScrollLeft,
        Math.max(0, getNormalizedScrollLeft(container))
      );
      const cardStepDistance = getCardStepDistance(container);
      const unclampedTargetOffset =
        direction === 'next'
          ? normalizedScrollLeft + cardStepDistance
          : normalizedScrollLeft - cardStepDistance;
      const targetOffset = Math.min(
        maxScrollLeft,
        Math.max(0, unclampedTargetOffset)
      );
      const nextPendingHide = {
        hideLeftHint:
          direction === 'previous' && targetOffset <= SCROLL_EDGE_EPSILON,
        hideRightHint:
          direction === 'next' &&
          targetOffset >= maxScrollLeft - SCROLL_EDGE_EPSILON
      };
      setPendingBoundaryHide((previousState) =>
        previousState.hideLeftHint === nextPendingHide.hideLeftHint &&
        previousState.hideRightHint === nextPendingHide.hideRightHint
          ? previousState
          : nextPendingHide
      );
      if (
        Math.abs(targetOffset - normalizedScrollLeft) <= SCROLL_EDGE_EPSILON
      ) {
        return;
      }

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

      const normalizedScrollLeft = Math.min(
        maxScrollLeft,
        Math.max(0, getNormalizedScrollLeft(container))
      );
      setPendingBoundaryHide((previousState) => {
        const nextState = {
          hideLeftHint:
            previousState.hideLeftHint &&
            normalizedScrollLeft > SCROLL_EDGE_EPSILON,
          hideRightHint:
            previousState.hideRightHint &&
            normalizedScrollLeft < maxScrollLeft - SCROLL_EDGE_EPSILON
        };

        return previousState.hideLeftHint === nextState.hideLeftHint &&
          previousState.hideRightHint === nextState.hideRightHint
          ? previousState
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

  const scrollToPreviousCard = useCallback(() => {
    scrollToAdjacentCard('previous');
  }, [scrollToAdjacentCard]);

  const scrollToNextCard = useCallback(() => {
    scrollToAdjacentCard('next');
  }, [scrollToAdjacentCard]);

  return {
    scrollToPreviousCard,
    scrollToNextCard,
    hideLeftHint: pendingBoundaryHide.hideLeftHint,
    hideRightHint: pendingBoundaryHide.hideRightHint
  };
}
