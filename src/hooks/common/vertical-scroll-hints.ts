import {
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState
} from 'react';

const SCROLL_EDGE_EPSILON = 2;
const MIN_OVERFLOW_TO_SHOW_HINTS = 24;

interface VerticalScrollHints {
  showTop: boolean;
  showBottom: boolean;
}

export function useVerticalScrollHints(
  containerRef: RefObject<HTMLElement | null>
): VerticalScrollHints {
  const [state, setState] = useState<VerticalScrollHints>({
    showTop: false,
    showBottom: false
  });

  const rafId = useRef<number | null>(null);

  const updateState = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;

    const maxScrollTop = Math.max(
      0,
      container.scrollHeight - container.clientHeight
    );
    if (maxScrollTop <= MIN_OVERFLOW_TO_SHOW_HINTS) {
      setState((prev) =>
        prev.showTop || prev.showBottom
          ? { showTop: false, showBottom: false }
          : prev
      );

      return;
    }

    const scrollTop = container.scrollTop;
    const nextState = {
      showTop: scrollTop > SCROLL_EDGE_EPSILON,
      showBottom: scrollTop < maxScrollTop - SCROLL_EDGE_EPSILON
    };

    setState((prev) =>
      prev.showTop === nextState.showTop &&
      prev.showBottom === nextState.showBottom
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
