import * as React from 'react';

import { useVirtualizer } from '@tanstack/react-virtual';

import { api } from '@/api';
import type { StockItemListItem } from '@/api/stock/types';

interface UseProductPickerOptions {
  branchId: string;
  selectedIds: Set<string>;
  onSelect: (item: StockItemListItem) => void;
  onRemove: (id: string) => void;
}

export function useProductPicker(options: UseProductPickerOptions) {
  const [isOpen, setIsOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [scrollElement, setScrollElement] =
    React.useState<HTMLDivElement | null>(null);
  const [highlightedIndex, setHighlightedIndex] = React.useState(0);

  const searchInputRef = React.useRef<HTMLInputElement>(null);

  const stockItemsQuery = api.stock.hooks.useGetStockItems(
    {
      search: searchQuery || undefined,
      branchId: options.branchId || undefined,
      limit: 100
    },
    { enabled: isOpen && !!options.branchId }
  );

  const filteredItems = React.useMemo(() => {
    return stockItemsQuery.data?.data ?? [];
  }, [stockItemsQuery.data?.data]);

  const virtualizer = useVirtualizer({
    count: filteredItems.length,
    getScrollElement: () => scrollElement,
    estimateSize: () => 52,
    overscan: 5,
    paddingStart: 4,
    paddingEnd: 4
  });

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

  const handleOpenChange = React.useCallback((open: boolean) => {
    setIsOpen(open);
    if (!open) {
      setSearchQuery('');
      setHighlightedIndex(0);
    }
  }, []);

  React.useEffect(() => {
    setHighlightedIndex(0);
  }, [searchQuery]);

  React.useEffect(() => {
    if (isOpen && searchInputRef.current) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 0);
    }
  }, [isOpen]);

  return {
    isOpen,
    searchQuery,
    filteredItems,
    virtualizer,
    isLoading: stockItemsQuery.isLoading,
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
