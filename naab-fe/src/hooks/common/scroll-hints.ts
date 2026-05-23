import { type RefObject, useEffect, useRef, useState } from 'react';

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
  const optionsRef = useRef(options);
  optionsRef.current = options;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const sync = () => {
      const { getNextState, areEqual } = optionsRef.current;
      const next = getNextState(el);
      setState((prev) => (areEqual(prev, next) ? prev : next));
    };

    const schedule = () => {
      if (rafId.current !== null) return;
      rafId.current = requestAnimationFrame(() => {
        rafId.current = null;
        sync();
      });
    };

    sync();
    el.addEventListener('scroll', schedule, { passive: true });

    const ro = new ResizeObserver(schedule);
    const observeResize = (node: HTMLElement) => {
      ro.observe(node);
    };
    observeResize(el);
    for (const child of el.children) {
      if (child instanceof HTMLElement) observeResize(child);
    }

    const mo = new MutationObserver((mutations) => {
      for (const { addedNodes } of mutations) {
        for (const node of addedNodes) {
          if (node instanceof HTMLElement) observeResize(node);
        }
      }
      schedule();
    });
    mo.observe(el, { childList: true, subtree: true });

    return () => {
      el.removeEventListener('scroll', schedule);
      ro.disconnect();
      mo.disconnect();
      if (rafId.current !== null) cancelAnimationFrame(rafId.current);
    };
  }, [containerRef]);

  return state;
}

export function shouldHideScrollHints(maxScroll: number): boolean {
  return maxScroll <= 24;
}
