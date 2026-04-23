import * as React from 'react';
import type { StockItemListItem } from '@/lib/convex/api';
import { api as convexApi } from '@/lib/convex/api';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { useDebouncer } from '@tanstack/react-pacer';
import { useVirtualizer } from '@tanstack/react-virtual';
import { useQuery } from '@/lib/convex/convex-react-bindings';
import { SEARCH_INPUT_DEBOUNCE_MS } from '@/constants/common/search';
import { canAutoFocus } from '@/utils/common/can-auto-focus';

interface ProductPickerPropsHook {
  branchId: string;
  selectedIds: Set<string>;
  onSelect: (item: StockItemListItem) => void;
  onRemove: (id: string) => void;
  excludeOutOfStock?: boolean;
}

const SCROLL_THRESHOLD = 0.8;
const PAGE_SIZE = 250;

export function useProductPicker(props:ProductPickerPropsHook) {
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

  const authedQuerySkip = useConvexAuthedQuerySkip();
  const listParams = React.useMemo(
    () => ({
      page: 1,
      limit: PAGE_SIZE,
      search: debouncedSearch || undefined,
      branchId: props.branchId || undefined,
      ...(props.excludeOutOfStock
        ? { excludeOutOfStock: 'true' as const }
        : {})
    }),
    [debouncedSearch, props.branchId, props.excludeOutOfStock]
  );
  const stockList = useQuery(
    convexApi.stockItems.listPageForActiveClinic,
    isOpen && props.branchId && !authedQuerySkip ? listParams : 'skip'
  );

  const fetchNextPage = React.useCallback(async () => undefined, []);
  const hasNextPage = false;
  const isFetchingNextPage = false;

  const filteredItems = React.useMemo(() => {
    const rows = stockList?.data ?? [];
    if (!props.excludeOutOfStock) {
      return rows;
    }

    return rows.filter((item) => Math.floor(Number(item.quantity ?? 0)) > 0);
  }, [props.excludeOutOfStock, stockList?.data]);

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
      if (props.selectedIds.has(item.id)) {
        props.onRemove(item.id);
      } else {
        props.onSelect(item);
      }
    },
    [props]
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
  const listLoading =
    Boolean(isOpen && props.branchId && !authedQuerySkip) &&
    stockList === undefined;

  return {
    isOpen,
    searchQuery: inputValue,
    filteredItems,
    virtualizer,
    isLoading: listLoading && filteredItems.length === 0,
    isFetching: listLoading || isSearching,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    selectedIds: props.selectedIds,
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
