import {
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState
} from 'react';

interface UseTruncateTextOptions {
  children: ReactNode;
  title?: string;
}

function getTruncatedTitle(
  element: HTMLElement,
  titleOverride?: string
): string | undefined {
  if (element.scrollWidth <= element.clientWidth) {
    return undefined;
  }

  const text = titleOverride ?? element.textContent?.trim();

  return text || undefined;
}

export function useTruncateText(options: UseTruncateTextOptions) {
  const elementRef = useRef<HTMLElement | null>(null);
  const [title, setTitle] = useState<string | undefined>(undefined);
  const rafId = useRef<number | null>(null);

  const sync = useCallback(() => {
    const element = elementRef.current;
    if (!element) {
      setTitle(undefined);

      return;
    }

    const nextTitle = getTruncatedTitle(element, options.title);
    setTitle((previous) => (previous === nextTitle ? previous : nextTitle));
  }, [options.title]);

  const syncRef = useRef(sync);
  syncRef.current = sync;

  const schedule = useCallback(() => {
    if (rafId.current !== null) {
      return;
    }

    rafId.current = requestAnimationFrame(() => {
      rafId.current = null;
      syncRef.current();
    });
  }, []);

  useEffect(() => {
    sync();
  }, [options.children, sync]);

  useEffect(() => {
    const element = elementRef.current;
    if (!element) {
      return;
    }

    const resizeObserver = new ResizeObserver(schedule);
    resizeObserver.observe(element);

    const mutationObserver = new MutationObserver(schedule);
    mutationObserver.observe(element, {
      childList: true,
      subtree: true,
      characterData: true
    });

    return () => {
      resizeObserver.disconnect();
      mutationObserver.disconnect();
      if (rafId.current !== null) {
        cancelAnimationFrame(rafId.current);
        rafId.current = null;
      }
    };
  }, [schedule]);

  return {
    elementRef,
    title
  };
}
