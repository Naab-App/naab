import * as React from 'react';
import {
  type FloatingSlabState,
  getFloatingSlabLayout
} from '@/components/ui/floating-list-slab';

export const FLOATING_LIST_HIGHLIGHT_ITEM_ATTR =
  'data-floating-list-highlight-item';

interface UseFloatingListHighlightProps<T> {
  isOpen: boolean;
  items: T[];
  getItemKey: (item: T) => string | number;
  listContainerElement: HTMLElement | null;
  resetKey?: string | number | boolean | null;
  initialIndex?: number;
  itemAttribute?: string;
  stopPropagationOnSelect?: boolean;
  onSelect?: (item: T, index: number) => void;
  onClose?: () => void;
}

const clampIndex = (index: number, length: number) =>
  length <= 0 ? -1 : Math.max(0, Math.min(index, length - 1));

const getInitialIndex = (initialIndex: number | undefined, length: number) =>
  length <= 0
    ? -1
    : initialIndex == null || initialIndex < 0
      ? 0
      : clampIndex(initialIndex, length);

const MAX_SLAB_LAYOUT_ATTEMPTS = 64;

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
    onSelect,
    onClose,
    stopPropagationOnSelect
  } = props;

  const length = items.length;
  const [highlightedIndex, setHighlightedIndexState] = React.useState(-1);
  const [slabHighlight, setSlabHighlight] =
    React.useState<FloatingSlabState | null>(null);

  const highlightedIndexRef = React.useRef(-1);
  const itemsRef = React.useRef(items);
  const getItemKeyRef = React.useRef(getItemKey);
  const pendingScrollRef = React.useRef(false);
  const prevOpenRef = React.useRef(false);
  const prevResetKeyRef = React.useRef(resetKey);
  const prevListContainerRef = React.useRef<HTMLElement | null>(null);

  itemsRef.current = items;
  getItemKeyRef.current = getItemKey;

  const markPendingScroll = React.useCallback(() => {
    pendingScrollRef.current = true;
  }, []);

  const requestHighlightForIndex = React.useCallback(
    (index: number, options?: { scroll?: boolean }) => {
      const nextIndex = clampIndex(index, length);
      if (nextIndex < 0) {
        setHighlightedIndexState(-1);

        return;
      }
      if (options?.scroll) {
        markPendingScroll();
      }
      setHighlightedIndexState(nextIndex);
    },
    [length, markPendingScroll]
  );

  React.useLayoutEffect(() => {
    const containerChanged =
      prevListContainerRef.current !== listContainerElement;
    prevListContainerRef.current = listContainerElement;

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
      markPendingScroll();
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
    markPendingScroll
  ]);

  const effectiveIndex =
    !isOpen || length === 0 ? -1 : clampIndex(highlightedIndex, length);
  highlightedIndexRef.current = effectiveIndex;

  const stepHighlight = React.useCallback(
    (index: number) => {
      if (!isOpen || length === 0) return;
      requestHighlightForIndex(index, { scroll: true });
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
    let rafId = 0;
    let scrollRafId = 0;
    let attempts = 0;

    const applySlab = (): boolean => {
      if (cancelled) return false;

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

      const key = getItemKeyRef.current(item);
      const el = container.querySelector(
        `[${itemAttribute}="${CSS.escape(String(key))}"]`
      );
      if (!(el instanceof HTMLElement)) return false;
      if (
        container.clientWidth === 0 ||
        el.getBoundingClientRect().height === 0
      ) {
        return false;
      }

      const shouldScroll = pendingScrollRef.current;
      let scrollChanged = false;
      if (shouldScroll) {
        pendingScrollRef.current = false;
        const scrollBefore = container.scrollTop;
        el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        scrollChanged = Math.abs(container.scrollTop - scrollBefore) > 0.5;
      }

      setSlabHighlight({
        layout: getFloatingSlabLayout(el, container),
        itemKey: String(key),
        instantTransition: shouldScroll && scrollChanged
      });

      return true;
    };

    const scheduleApply = () => {
      if (!cancelled) applySlab();
    };

    const tryApplySlab = () => {
      if (cancelled || applySlab() || ++attempts >= MAX_SLAB_LAYOUT_ATTEMPTS) {
        return;
      }
      rafId = requestAnimationFrame(tryApplySlab);
    };

    tryApplySlab();

    const onScroll = () => {
      if (scrollRafId) return;
      scrollRafId = requestAnimationFrame(() => {
        scrollRafId = 0;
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
      cancelAnimationFrame(rafId);
      if (scrollRafId) cancelAnimationFrame(scrollRafId);
      container.removeEventListener('scroll', onScroll);
      resizeObserver?.disconnect();
    };
  }, [effectiveIndex, isOpen, itemAttribute, length, listContainerElement]);

  return React.useMemo(
    () => ({
      highlightedIndex: effectiveIndex,
      highlightedIndexRef,
      slabHighlight,
      requestHighlightForIndex,
      onArrowDown,
      onArrowUp,
      handleKeyDown
    }),
    [
      effectiveIndex,
      slabHighlight,
      requestHighlightForIndex,
      onArrowDown,
      onArrowUp,
      handleKeyDown
    ]
  );
}
