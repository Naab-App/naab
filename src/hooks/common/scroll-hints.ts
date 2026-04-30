import {
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState
} from 'react';

interface ScrollHintsOptions<TState> {
  emptyState: TState;
  getNextState: (container: HTMLElement) => TState;
  areEqual: (current: TState, next: TState) => boolean;
}

export function useScrollHints<TState>(
  containerRef: RefObject<HTMLElement | null>,
  options: ScrollHintsOptions<TState>
): TState {
  const [state, setState] = useState<TState>(options.emptyState);
  const rafId = useRef<number | null>(null);

  const updateState = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;

    const nextState = options.getNextState(container);
    setState((prev) => (options.areEqual(prev, nextState) ? prev : nextState));
  }, [containerRef, options]);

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

    const handleScroll = () => scheduleUpdate();
    container.addEventListener('scroll', handleScroll, { passive: true });

    const resizeObserver = new ResizeObserver(scheduleUpdate);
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

export function shouldHideScrollHints(maxScroll: number): boolean {
  return maxScroll <= 24;
}
