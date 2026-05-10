import * as React from 'react';
import {
  type FloatingSlabState,
  getFloatingSlabLayout
} from '@/components/ui/floating-list-slab';

export const FLOATING_LIST_HIGHLIGHT_ITEM_ATTR =
  'data-floating-list-highlight-item';

export type FloatingListHighlightScrollReason =
  | 'initial'
  | 'keyboard'
  | 'reset';

interface UseFloatingListHighlightProps<T> {
  isOpen: boolean;
  items: T[];
  getItemKey: (item: T) => string | number;
  listContainerElement: HTMLElement | null;
  resetKey?: string | number | boolean | null;
  initialIndex?: number;
  itemAttribute?: string;
  onScrollToItem?: (
    item: T,
    index: number,
    reason: FloatingListHighlightScrollReason
  ) => void;
}

function clampIndex(index: number, length: number): number {
  if (length <= 0) {
    return -1;
  }

  return Math.max(0, Math.min(index, length - 1));
}

function getInitialIndex(initialIndex: number | undefined, length: number) {
  if (length <= 0) {
    return -1;
  }

  if (initialIndex == null || initialIndex < 0) {
    return 0;
  }

  return clampIndex(initialIndex, length);
}

export function useFloatingListHighlight<T>(
  props: UseFloatingListHighlightProps<T>
) {
  const {
    isOpen,
    items,
    getItemKey,
    listContainerElement,
    resetKey = null,
    initialIndex,
    itemAttribute = FLOATING_LIST_HIGHLIGHT_ITEM_ATTR,
    onScrollToItem
  } = props;

  const length = items.length;
  const [highlightedIndex, setHighlightedIndexState] = React.useState(-1);
  const [slabHighlight, setSlabHighlight] =
    React.useState<FloatingSlabState | null>(null);

  const highlightedIndexRef = React.useRef(-1);
  const itemsRef = React.useRef(items);
  const getItemKeyRef = React.useRef(getItemKey);
  const onScrollToItemRef = React.useRef(onScrollToItem);
  const pendingScrollIntoViewRef = React.useRef(false);
  const prevOpenRef = React.useRef(false);
  const prevResetKeyRef = React.useRef(resetKey);
  const prevListContainerElementRef = React.useRef<HTMLElement | null>(null);

  itemsRef.current = items;
  getItemKeyRef.current = getItemKey;
  onScrollToItemRef.current = onScrollToItem;

  const scrollToHighlightedItem = React.useCallback(
    (index: number, reason: FloatingListHighlightScrollReason) => {
      const item = itemsRef.current[index];
      if (!item) {
        return;
      }

      pendingScrollIntoViewRef.current = true;
      onScrollToItemRef.current?.(item, index, reason);
    },
    []
  );

  const requestHighlightForIndex = React.useCallback(
    (
      index: number,
      options?: {
        scroll?: boolean;
        reason?: FloatingListHighlightScrollReason;
      }
    ) => {
      const nextIndex = clampIndex(index, length);
      if (nextIndex < 0) {
        setHighlightedIndexState(-1);

        return;
      }

      if (options?.scroll) {
        scrollToHighlightedItem(nextIndex, options.reason ?? 'keyboard');
      }

      setHighlightedIndexState(nextIndex);
    },
    [length, scrollToHighlightedItem]
  );

  React.useLayoutEffect(() => {
    const containerChanged =
      prevListContainerElementRef.current !== listContainerElement;
    prevListContainerElementRef.current = listContainerElement;

    if (!isOpen || length === 0) {
      prevOpenRef.current = isOpen;
      prevResetKeyRef.current = resetKey;
      setHighlightedIndexState(-1);

      return;
    }

    const opened = !prevOpenRef.current && isOpen;
    const resetChanged = !Object.is(prevResetKeyRef.current, resetKey);
    prevOpenRef.current = isOpen;
    prevResetKeyRef.current = resetKey;

    if (opened || resetChanged || (containerChanged && listContainerElement)) {
      const currentIndex = highlightedIndexRef.current;
      const nextIndex =
        opened || resetChanged || currentIndex < 0
          ? getInitialIndex(initialIndex, length)
          : clampIndex(currentIndex, length);

      scrollToHighlightedItem(
        nextIndex,
        opened ? 'initial' : resetChanged ? 'reset' : 'initial'
      );
      setHighlightedIndexState(nextIndex);

      return;
    }

    setHighlightedIndexState((prev) =>
      prev < 0
        ? getInitialIndex(initialIndex, length)
        : clampIndex(prev, length)
    );
  }, [
    initialIndex,
    isOpen,
    length,
    listContainerElement,
    resetKey,
    scrollToHighlightedItem
  ]);

  const effectiveIndex =
    !isOpen || length === 0 ? -1 : clampIndex(highlightedIndex, length);

  highlightedIndexRef.current = effectiveIndex;

  const onArrowDown = React.useCallback(() => {
    if (!isOpen || length === 0) {
      return;
    }

    const currentIndex = highlightedIndexRef.current;
    requestHighlightForIndex(currentIndex + 1, {
      scroll: true,
      reason: 'keyboard'
    });
  }, [isOpen, length, requestHighlightForIndex]);

  const onArrowUp = React.useCallback(() => {
    if (!isOpen || length === 0) {
      return;
    }

    const currentIndex = highlightedIndexRef.current;
    requestHighlightForIndex(currentIndex <= 0 ? 0 : currentIndex - 1, {
      scroll: true,
      reason: 'keyboard'
    });
  }, [isOpen, length, requestHighlightForIndex]);

  React.useLayoutEffect(() => {
    if (effectiveIndex < 0 || !isOpen || length === 0) {
      setSlabHighlight(null);

      return;
    }

    const container = listContainerElement;
    if (!container) {
      setSlabHighlight(null);

      return;
    }

    let cancelled = false;
    let scrollSyncRaf = 0;
    let rafChain = 0;
    let doubleRafOuter = 0;
    let doubleRafInner = 0;

    const applySlab = (): boolean => {
      if (cancelled) {
        return false;
      }

      const idx = highlightedIndexRef.current;
      if (idx < 0 || !isOpen) {
        setSlabHighlight(null);

        return false;
      }

      const item = itemsRef.current[idx];
      if (!item) {
        setSlabHighlight(null);

        return false;
      }

      const listEl = listContainerElement;
      if (!listEl) {
        setSlabHighlight(null);

        return false;
      }

      const key = getItemKeyRef.current(item);
      const el = listEl.querySelector(
        `[${itemAttribute}="${CSS.escape(String(key))}"]`
      );

      if (!(el instanceof HTMLElement)) {
        return false;
      }

      if (listEl.clientWidth === 0 || el.getBoundingClientRect().height === 0) {
        return false;
      }

      const shouldScroll = pendingScrollIntoViewRef.current;
      let scrollChanged = false;
      if (shouldScroll) {
        pendingScrollIntoViewRef.current = false;
        const scrollBefore = listEl.scrollTop;
        el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        scrollChanged = Math.abs(listEl.scrollTop - scrollBefore) > 0.5;
      }

      setSlabHighlight({
        layout: getFloatingSlabLayout(el, listEl),
        itemKey: String(key),
        instantTransition: shouldScroll && scrollChanged
      });

      return true;
    };

    let attempts = 0;
    const maxAttempts = 64;

    const tryApplySlab = () => {
      if (cancelled) {
        return;
      }

      if (applySlab()) {
        return;
      }

      attempts += 1;
      if (attempts < maxAttempts) {
        rafChain = requestAnimationFrame(tryApplySlab);
      }
    };

    tryApplySlab();

    queueMicrotask(() => {
      if (!cancelled) {
        applySlab();
      }
    });

    const timeout0Id = window.setTimeout(() => {
      if (!cancelled) {
        applySlab();
      }
    }, 0);

    doubleRafOuter = requestAnimationFrame(() => {
      doubleRafInner = requestAnimationFrame(() => {
        if (!cancelled) {
          applySlab();
        }
      });
    });

    const onScroll = () => {
      if (scrollSyncRaf) {
        return;
      }

      scrollSyncRaf = requestAnimationFrame(() => {
        scrollSyncRaf = 0;
        if (!cancelled) {
          applySlab();
        }
      });
    };

    container.addEventListener('scroll', onScroll, { passive: true });

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            if (!cancelled) {
              applySlab();
            }
          })
        : null;

    resizeObserver?.observe(container);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafChain);
      cancelAnimationFrame(doubleRafOuter);
      cancelAnimationFrame(doubleRafInner);
      window.clearTimeout(timeout0Id);
      if (scrollSyncRaf) {
        cancelAnimationFrame(scrollSyncRaf);
      }
      container.removeEventListener('scroll', onScroll);
      resizeObserver?.disconnect();
    };
  }, [
    effectiveIndex,
    highlightedIndex,
    isOpen,
    itemAttribute,
    length,
    listContainerElement,
    resetKey
  ]);

  return React.useMemo(
    () => ({
      highlightedIndex: effectiveIndex,
      highlightedIndexRef,
      slabHighlight,
      requestHighlightForIndex,
      onArrowDown,
      onArrowUp
    }),
    [
      effectiveIndex,
      slabHighlight,
      requestHighlightForIndex,
      onArrowDown,
      onArrowUp
    ]
  );
}
