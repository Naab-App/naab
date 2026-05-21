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

const clampIndex = (index: number, length: number) =>
  length <= 0 ? -1 : Math.max(0, Math.min(index, length - 1));

const getInitialIndex = (initialIndex: number | undefined, length: number) =>
  length <= 0
    ? -1
    : initialIndex == null || initialIndex < 0
      ? 0
      : clampIndex(initialIndex, length);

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
      if (!item) return;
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
      const current = highlightedIndexRef.current;
      const nextIndex =
        opened || resetChanged || current < 0
          ? getInitialIndex(initialIndex, length)
          : clampIndex(current, length);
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

  const stepHighlight = React.useCallback(
    (index: number) => {
      if (!isOpen || length === 0) return;
      requestHighlightForIndex(index, { scroll: true, reason: 'keyboard' });
    },
    [isOpen, length, requestHighlightForIndex]
  );

  const onArrowDown = React.useCallback(
    () => stepHighlight(highlightedIndexRef.current + 1),
    [stepHighlight]
  );

  const onArrowUp = React.useCallback(
    () => stepHighlight(Math.max(0, highlightedIndexRef.current - 1)),
    [stepHighlight]
  );

  React.useLayoutEffect(() => {
    if (
      effectiveIndex < 0 ||
      !isOpen ||
      length === 0 ||
      !listContainerElement
    ) {
      setSlabHighlight(null);

      return;
    }

    const container = listContainerElement;
    let cancelled = false;
    let rafChain = 0;
    let scrollSyncRaf = 0;
    let doubleRafOuter = 0;
    let doubleRafInner = 0;
    let attempts = 0;

    const applySlab = (): boolean => {
      if (cancelled) return false;

      const idx = highlightedIndexRef.current;
      if (idx < 0 || !isOpen) {
        setSlabHighlight(null);

        return false;
      }

      const item = itemsRef.current[idx];
      const listEl = listContainerElement;
      if (!item || !listEl) {
        setSlabHighlight(null);

        return false;
      }

      const key = getItemKeyRef.current(item);
      const el = listEl.querySelector(
        `[${itemAttribute}="${CSS.escape(String(key))}"]`
      );
      if (!(el instanceof HTMLElement)) return false;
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

    const scheduleApply = () => {
      if (!cancelled) applySlab();
    };

    const tryApplySlab = () => {
      if (cancelled || applySlab() || ++attempts >= 64) return;
      rafChain = requestAnimationFrame(tryApplySlab);
    };

    tryApplySlab();
    queueMicrotask(scheduleApply);
    const timeout0Id = window.setTimeout(scheduleApply, 0);
    doubleRafOuter = requestAnimationFrame(() => {
      doubleRafInner = requestAnimationFrame(scheduleApply);
    });

    const onScroll = () => {
      if (scrollSyncRaf) return;
      scrollSyncRaf = requestAnimationFrame(() => {
        scrollSyncRaf = 0;
        scheduleApply();
      });
    };

    container.addEventListener('scroll', onScroll, { passive: true });
    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(scheduleApply)
        : null;
    resizeObserver?.observe(container);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafChain);
      cancelAnimationFrame(doubleRafOuter);
      cancelAnimationFrame(doubleRafInner);
      window.clearTimeout(timeout0Id);
      if (scrollSyncRaf) cancelAnimationFrame(scrollSyncRaf);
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
