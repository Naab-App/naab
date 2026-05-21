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
  const [state, setState] = useState(options.emptyState);
  const rafId = useRef<number | null>(null);

  const sync = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const next = options.getNextState(el);
    setState((prev) => (options.areEqual(prev, next) ? prev : next));
  }, [containerRef, options]);

  const schedule = useCallback(() => {
    if (rafId.current !== null) return;
    rafId.current = requestAnimationFrame(() => {
      rafId.current = null;
      sync();
    });
  }, [sync]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    sync();
    el.addEventListener('scroll', schedule, { passive: true });
    const ro = new ResizeObserver(schedule);
    ro.observe(el);
    for (const child of el.children) ro.observe(child);
    const mo = new MutationObserver((mutations) => {
      for (const { addedNodes } of mutations) {
        for (const node of addedNodes) {
          if (node instanceof HTMLElement) ro.observe(node);
        }
      }
      schedule();
    });
    mo.observe(el, { childList: true, subtree: true, characterData: true });

    return () => {
      el.removeEventListener('scroll', schedule);
      ro.disconnect();
      mo.disconnect();
      if (rafId.current !== null) cancelAnimationFrame(rafId.current);
    };
  }, [containerRef, schedule, sync]);

  return state;
}

export function shouldHideScrollHints(maxScroll: number): boolean {
  return maxScroll <= 24;
}
