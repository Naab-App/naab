import { type RefObject, useCallback, useEffect, useState } from 'react';

const SCROLL_EDGE_EPSILON = 2;
const MIN_OVERFLOW_TO_SHOW_HINTS = 24;

type RtlScrollBehavior = 'negative' | 'reverse' | 'default';

let rtlScrollBehaviorCache: RtlScrollBehavior | null = null;

interface HorizontalScrollHints {
  showLeft: boolean;
  showRight: boolean;
}

function detectRtlScrollBehavior(): RtlScrollBehavior {
  if (rtlScrollBehaviorCache) return rtlScrollBehaviorCache;
  if (typeof document === 'undefined') return 'reverse';

  const scrollContainer = document.createElement('div');
  scrollContainer.style.width = '4px';
  scrollContainer.style.height = '1px';
  scrollContainer.style.position = 'absolute';
  scrollContainer.style.top = '-9999px';
  scrollContainer.style.overflow = 'scroll';
  scrollContainer.style.direction = 'rtl';

  const content = document.createElement('div');
  content.style.width = '8px';
  content.style.height = '1px';
  scrollContainer.appendChild(content);
  document.body.appendChild(scrollContainer);

  if (scrollContainer.scrollLeft > 0) {
    rtlScrollBehaviorCache = 'default';
  } else {
    scrollContainer.scrollLeft = 1;
    rtlScrollBehaviorCache =
      scrollContainer.scrollLeft === 0 ? 'negative' : 'reverse';
  }

  document.body.removeChild(scrollContainer);

  return rtlScrollBehaviorCache;
}

function getNormalizedScrollLeft(container: HTMLElement): number {
  const maxScrollLeft = Math.max(
    0,
    container.scrollWidth - container.clientWidth
  );
  if (maxScrollLeft <= SCROLL_EDGE_EPSILON) return 0;

  const direction = getComputedStyle(container).direction;
  if (direction !== 'rtl') return container.scrollLeft;

  const rtlBehavior = detectRtlScrollBehavior();
  switch (rtlBehavior) {
    case 'negative':
      return container.scrollLeft + maxScrollLeft;
    case 'reverse':
      return maxScrollLeft - container.scrollLeft;
    default:
      return container.scrollLeft;
  }
}

export function useHorizontalScrollHints(
  containerRef: RefObject<HTMLElement | null>
): HorizontalScrollHints {
  const [state, setState] = useState<HorizontalScrollHints>({
    showLeft: false,
    showRight: false
  });

  const updateState = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;

    const maxScrollLeft = Math.max(
      0,
      container.scrollWidth - container.clientWidth
    );
    if (maxScrollLeft <= MIN_OVERFLOW_TO_SHOW_HINTS) {
      setState((prev) =>
        prev.showLeft || prev.showRight
          ? { showLeft: false, showRight: false }
          : prev
      );

      return;
    }

    const normalizedScrollLeft = Math.min(
      maxScrollLeft,
      Math.max(0, getNormalizedScrollLeft(container))
    );
    const nextState = {
      showLeft: normalizedScrollLeft > SCROLL_EDGE_EPSILON,
      showRight: normalizedScrollLeft < maxScrollLeft - SCROLL_EDGE_EPSILON
    };

    setState((prev) =>
      prev.showLeft === nextState.showLeft &&
      prev.showRight === nextState.showRight
        ? prev
        : nextState
    );
  }, [containerRef]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    updateState();

    let rafId: number | null = null;
    const handleScroll = () => {
      if (rafId !== null) return;

      rafId = requestAnimationFrame(() => {
        rafId = null;
        updateState();
      });
    };

    container.addEventListener('scroll', handleScroll, { passive: true });

    const resizeObserver = new ResizeObserver(() => {
      updateState();
    });
    resizeObserver.observe(container);

    const mutationObserver = new MutationObserver(() => {
      updateState();
    });
    mutationObserver.observe(container, {
      childList: true,
      subtree: true,
      characterData: true
    });

    return () => {
      container.removeEventListener('scroll', handleScroll);
      resizeObserver.disconnect();
      mutationObserver.disconnect();
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [containerRef, updateState]);

  return state;
}
