import {
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState
} from 'react';

const SCROLL_AT_TOP_EPSILON = 2;
const MIN_OVERFLOW_TO_SHOW = 24;

interface BottomScrollAwarenessOptions {
  minOverflowToShow?: number;
}

export function useBottomScrollAwareness(
  containerRef: RefObject<HTMLElement | null>,
  options?: BottomScrollAwarenessOptions
): boolean {
  const [showBelow, setShowBelow] = useState(false);
  const hasScrolledRef = useRef(false);
  const minOverflowToShow = options?.minOverflowToShow ?? MIN_OVERFLOW_TO_SHOW;

  const updateState = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;

    if (hasScrolledRef.current) {
      setShowBelow(false);

      return;
    }

    const maxScrollTop = Math.max(
      0,
      container.scrollHeight - container.clientHeight
    );
    if (maxScrollTop <= minOverflowToShow) {
      setShowBelow(false);

      return;
    }

    const atTop = container.scrollTop < SCROLL_AT_TOP_EPSILON;
    if (!atTop) {
      hasScrolledRef.current = true;
      setShowBelow(false);

      return;
    }

    setShowBelow(true);
  }, [containerRef, minOverflowToShow]);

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

    const resizeObserver = new ResizeObserver(updateState);
    resizeObserver.observe(container);

    const mutationObserver = new MutationObserver(updateState);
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

  return showBelow;
}
