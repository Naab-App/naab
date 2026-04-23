import * as React from 'react';
import type { StockItemListItem } from '@/lib/convex/api';
import { api } from '@/lib/convex/live-data';
import { useDebouncer } from '@tanstack/react-pacer';
import { useVirtualizer } from '@tanstack/react-virtual';
import { SEARCH_INPUT_DEBOUNCE_MS } from '@/constants/common/search';
import { canAutoFocus } from '@/utils/common/can-auto-focus';

interface UseProductPickerOptions {
  branchId: string;
  selectedIds: Set<string>;
  onSelect: (item: StockItemListItem) => void;
  onRemove: (id: string) => void;
  excludeOutOfStock?: boolean;
}

const SCROLL_THRESHOLD = 0.8;
const PAGE_SIZE = 250;

export function useProductPicker(options: UseProductPickerOptions) {
  const [isOpen, setIsOpen] = React.useState(false);
  const [inputValue, setInputValue] = React.useState('');
  const [debouncedSearch, setDebouncedSearch] = React.useState('');
  const [scrollElement, setScrollElement] =
    React.useState<HTMLDivElement | null>(null);
  const [highlightedIndex, setHighlightedIndex] = React.useState(0);

  const searchInputRef = React.useRef<HTMLInputElement>(null);

  const searchDebouncer = useDebouncer(
    (value: string) => {
      setDebouncedSearch(value);
    },
    { wait: SEARCH_INPUT_DEBOUNCE_MS },
    () => null
  );

  const stockItemsQuery = api.stock.hooks.useInfiniteStockItems(
    {
      search: debouncedSearch || undefined,
      branchId: options.branchId || undefined,
      ...(options.excludeOutOfStock
        ? { excludeOutOfStock: 'true' as const }
        : {})
    },
    { enabled: isOpen && !!options.branchId, limit: PAGE_SIZE }
  );
  const { fetchNextPage, hasNextPage, isFetchingNextPage } = stockItemsQuery;

  const filteredItems = React.useMemo(() => {
    const rows = stockItemsQuery.data?.pages.flatMap((page) => page.data) ?? [];
    if (!options.excludeOutOfStock) {
      return rows;
    }

    return rows.filter((item) => Math.floor(Number(item.quantity ?? 0)) > 0);
  }, [options.excludeOutOfStock, stockItemsQuery.data?.pages]);

  const virtualizer = useVirtualizer({
    count: filteredItems.length,
    getScrollElement: () => scrollElement,
    estimateSize: () => 52,
    overscan: 5,
    paddingStart: 4,
    paddingEnd: 4
  });

  const handleScroll = React.useCallback(() => {
    if (!scrollElement) return;
    if (!hasNextPage || isFetchingNextPage) return;

    const { scrollTop, scrollHeight, clientHeight } = scrollElement;
    const scrollPercentage = (scrollTop + clientHeight) / scrollHeight;

    if (scrollPercentage > SCROLL_THRESHOLD) {
      void fetchNextPage();
    }
  }, [scrollElement, hasNextPage, isFetchingNextPage, fetchNextPage]);

  React.useEffect(() => {
    if (!scrollElement) return;

    scrollElement.addEventListener('scroll', handleScroll);

    return () => scrollElement.removeEventListener('scroll', handleScroll);
  }, [scrollElement, handleScroll]);

  const handleSelect = React.useCallback(
    (item: StockItemListItem) => {
      if (options.selectedIds.has(item.id)) {
        options.onRemove(item.id);
      } else {
        options.onSelect(item);
      }
    },
    [options]
  );

  const handleKeyDown = React.useCallback(
    (e: React.KeyboardEvent) => {
      if (!isOpen) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setHighlightedIndex((prev) => {
          const next = Math.min(prev + 1, filteredItems.length - 1);
          virtualizer.scrollToIndex(next);

          return next;
        });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setHighlightedIndex((prev) => {
          const next = Math.max(prev - 1, 0);
          virtualizer.scrollToIndex(next);

          return next;
        });
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const item = filteredItems[highlightedIndex];
        if (item) {
          handleSelect(item);
        }
      }
    },
    [isOpen, filteredItems, highlightedIndex, handleSelect, virtualizer]
  );

  const handleOpenChange = React.useCallback(
    (open: boolean) => {
      setIsOpen(open);
      if (!open) {
        setInputValue('');
        setDebouncedSearch('');
        searchDebouncer.cancel();
        setHighlightedIndex(0);
      }
    },
    [searchDebouncer]
  );

  const setSearchQuery = React.useCallback(
    (value: string) => {
      setInputValue(value);
      searchDebouncer.maybeExecute(value);
      setHighlightedIndex(0);
    },
    [searchDebouncer]
  );

  React.useEffect(() => {
    setHighlightedIndex(0);
  }, []);

  React.useEffect(() => {
    if (isOpen && searchInputRef.current && canAutoFocus()) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 0);
    }
  }, [isOpen]);

  const isSearching = inputValue !== debouncedSearch;

  return {
    isOpen,
    searchQuery: inputValue,
    filteredItems,
    virtualizer,
    isLoading: stockItemsQuery.isLoading && filteredItems.length === 0,
    isFetching: stockItemsQuery.isFetching || isSearching,
    isFetchingNextPage: stockItemsQuery.isFetchingNextPage,
    hasNextPage: stockItemsQuery.hasNextPage,
    fetchNextPage: stockItemsQuery.fetchNextPage,
    selectedIds: options.selectedIds,
    setScrollElement,
    searchInputRef,
    setSearchQuery,
    handleSelect,
    handleOpenChange,
    highlightedIndex,
    handleKeyDown
  };
}

export type ProductPickerHook = ReturnType<typeof useProductPicker>;
