import {
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState
} from 'react';
import {
  SCROLL_EDGE_EPSILON,
  getMaxScrollLeft,
  getNormalizedScrollLeft
} from '@/utils/common/rtl-scroll';

const MIN_OVERFLOW_TO_SHOW_HINTS = 24;

interface HorizontalScrollHints {
  showLeft: boolean;
  showRight: boolean;
}

export function useHorizontalScrollHints(
  containerRef: RefObject<HTMLElement | null>
): HorizontalScrollHints {
  const [state, setState] = useState<HorizontalScrollHints>({
    showLeft: false,
    showRight: false
  });

  const rafId = useRef<number | null>(null);

  const updateState = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;

    const maxScrollLeft = getMaxScrollLeft(container);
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

  const scheduleUpdate = useCallback(() => {
    if (rafId.current !== null) return;

    rafId.current = requestAnimationFrame(() => {
      rafId.current = null;
      updateState();
    });
  }, [updateState]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    updateState();

    const handleScroll = () => {
      scheduleUpdate();
    };

    container.addEventListener('scroll', handleScroll, { passive: true });

    const resizeObserver = new ResizeObserver(() => {
      scheduleUpdate();
    });
    resizeObserver.observe(container);
    for (const child of container.children) {
      resizeObserver.observe(child);
    }

    const mutationObserver = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        for (const node of mutation.addedNodes) {
          if (node instanceof HTMLElement) resizeObserver.observe(node);
        }
      }
      scheduleUpdate();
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
      if (rafId.current !== null) cancelAnimationFrame(rafId.current);
    };
  }, [containerRef, updateState, scheduleUpdate]);

  return state;
}
