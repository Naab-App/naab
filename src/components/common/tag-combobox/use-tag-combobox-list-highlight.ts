import {
  type MutableRefObject,
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import {
  type FloatingSlabState,
  getFloatingSlabLayout
} from '@/components/ui/floating-list-slab';

type GetItemId<T> = (item: T) => string;

export interface UseTagComboboxListHighlightOptions<T> {
  isOpen: boolean;
  search: string;
  filteredItems: T[];
  getItemId: GetItemId<T>;
  listContainerElement: HTMLDivElement | null;
}

export interface UseTagComboboxListHighlightResult {
  highlightedIndex: number;
  highlightedIndexRef: MutableRefObject<number>;
  slabHighlight: FloatingSlabState | null;
  setHighlightIndex: (index: number) => void;
  requestHighlightForRow: (index: number) => void;
  onArrowDown: () => void;
  onArrowUp: () => void;
}

function clampIndex(index: number, length: number): number {
  if (length <= 0) {
    return 0;
  }

  return Math.max(0, Math.min(index, length - 1));
}

export function useTagComboboxListHighlight<T>(
  options: UseTagComboboxListHighlightOptions<T>
): UseTagComboboxListHighlightResult {
  const { isOpen, search, filteredItems, getItemId, listContainerElement } =
    options;

  const length = filteredItems.length;

  const [highlightedIndex, setHighlightedIndexState] = useState(0);

  const [slabHighlight, setSlabHighlight] = useState<FloatingSlabState | null>(
    null
  );

  const highlightedIndexRef = useRef(0);
  const filteredItemsRef = useRef(filteredItems);
  const getItemIdRef = useRef(getItemId);
  const pendingScrollIntoViewRef = useRef(false);
  const prevOpenRef = useRef(false);
  const prevSearchRef = useRef(search);

  filteredItemsRef.current = filteredItems;
  getItemIdRef.current = getItemId;

  useLayoutEffect(() => {
    if (!isOpen || length === 0) {
      prevOpenRef.current = isOpen;
      prevSearchRef.current = search;

      return;
    }

    const opened = !prevOpenRef.current && isOpen;
    const searchChanged = prevSearchRef.current !== search;
    prevOpenRef.current = isOpen;
    prevSearchRef.current = search;

    if (opened || searchChanged) {
      setHighlightedIndexState(0);
    } else {
      setHighlightedIndexState((prev) => clampIndex(prev, length));
    }
  }, [isOpen, search, length]);

  const setHighlightIndex = useCallback(
    (index: number) => {
      setHighlightedIndexState(clampIndex(index, length));
    },
    [length]
  );

  const requestHighlightForRow = useCallback(
    (index: number) => {
      setHighlightIndex(index);
    },
    [setHighlightIndex]
  );

  const onArrowDown = useCallback(() => {
    if (!isOpen || length === 0) {
      return;
    }

    pendingScrollIntoViewRef.current = true;
    setHighlightedIndexState((prev) => clampIndex(prev + 1, length));
  }, [isOpen, length]);

  const onArrowUp = useCallback(() => {
    if (!isOpen || length === 0) {
      return;
    }

    pendingScrollIntoViewRef.current = true;
    setHighlightedIndexState((prev) => clampIndex(prev - 1, length));
  }, [isOpen, length]);

  const effectiveIndex =
    !isOpen || length === 0 ? -1 : clampIndex(highlightedIndex, length);

  highlightedIndexRef.current = effectiveIndex;

  useLayoutEffect(() => {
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

      const items = filteredItemsRef.current;
      const item = items[idx];
      if (!item) {
        setSlabHighlight(null);

        return false;
      }

      const listEl = listContainerElement;
      if (!listEl) {
        setSlabHighlight(null);

        return false;
      }

      const id = getItemIdRef.current(item);
      const el = listEl.querySelector(
        `[data-tag-combobox-option="${CSS.escape(String(id))}"]`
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
        itemKey: String(id),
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
    length,
    listContainerElement,
    search
  ]);

  return useMemo(
    () => ({
      highlightedIndex: effectiveIndex < 0 ? 0 : effectiveIndex,
      highlightedIndexRef,
      slabHighlight,
      setHighlightIndex,
      requestHighlightForRow,
      onArrowDown,
      onArrowUp
    }),
    [
      effectiveIndex,
      slabHighlight,
      setHighlightIndex,
      requestHighlightForRow,
      onArrowDown,
      onArrowUp
    ]
  );
}
