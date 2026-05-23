import type { UseTruncateTextOptions } from '@/@types/common/components/truncate-text';
import { useCallback, useEffect, useRef, useState } from 'react';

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
  const elementRef = useRef<HTMLParagraphElement | HTMLSpanElement | null>(
    null
  );
  const [title, setTitle] = useState<string | undefined>(undefined);

  const assignElementRef = useCallback(
    (node: HTMLParagraphElement | HTMLSpanElement | null) => {
      elementRef.current = node;
    },
    []
  );

  useEffect(() => {
    const element = elementRef.current;
    if (!element) {
      setTitle(undefined);

      return;
    }

    const sync = () => {
      setTitle(getTruncatedTitle(element, options.title));
    };

    sync();

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(sync)
        : null;
    resizeObserver?.observe(element);

    const mutationObserver = new MutationObserver(sync);
    mutationObserver.observe(element, {
      childList: true,
      subtree: true,
      characterData: true
    });

    return () => {
      resizeObserver?.disconnect();
      mutationObserver.disconnect();
    };
  }, [options.children, options.title]);

  return {
    assignElementRef,
    title
  };
}
