import * as React from 'react';
import {
  type StockItemListItem,
  hooks as stockHooks
} from '@/lib/convex/data/stock';
import { useDebouncer } from '@tanstack/react-pacer';
import { SEARCH_INPUT_DEBOUNCE_MS } from '@/constants/common/search';

interface ProductPickerPropsHook {
  branchId: string;
  selectedIds: Set<string>;
  onSelect: (item: StockItemListItem) => void;
  onRemove: (id: string) => void;
  excludeOutOfStock?: boolean;
}

const PAGE_SIZE = 250;

export function useProductPicker(props: ProductPickerPropsHook) {
  const [isOpen, setIsOpen] = React.useState(false);
  const [inputValue, setInputValue] = React.useState('');
  const [debouncedSearch, setDebouncedSearch] = React.useState('');

  const searchDebouncer = useDebouncer(
    (value: string) => {
      setDebouncedSearch(value);
    },
    { wait: SEARCH_INPUT_DEBOUNCE_MS },
    () => null
  );

  const listParams = React.useMemo(
    () => ({
      page: 1,
      limit: PAGE_SIZE,
      search: debouncedSearch || undefined,
      branchId: props.branchId || undefined,
      ...(props.excludeOutOfStock ? { excludeOutOfStock: 'true' as const } : {})
    }),
    [debouncedSearch, props.branchId, props.excludeOutOfStock]
  );
  const stockListQuery = stockHooks.useGetStockItems(listParams, {
    enabled: isOpen && !!props.branchId
  });

  const filteredItems = React.useMemo(() => {
    const rows = stockListQuery.data?.data ?? [];
    if (!props.excludeOutOfStock) {
      return rows;
    }

    return rows.filter((item) => Math.floor(Number(item.quantity ?? 0)) > 0);
  }, [props.excludeOutOfStock, stockListQuery.data?.data]);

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

  const handleOpenChange = React.useCallback(
    (open: boolean) => {
      setIsOpen(open);
      if (!open) {
        setInputValue('');
        setDebouncedSearch('');
        searchDebouncer.cancel();
      }
    },
    [searchDebouncer]
  );

  const setSearchQuery = React.useCallback(
    (value: string) => {
      setInputValue(value);
      searchDebouncer.maybeExecute(value);
    },
    [searchDebouncer]
  );

  const isSearching = inputValue !== debouncedSearch;
  const listLoading = !!(isOpen && props.branchId) && stockListQuery.isPending;

  return {
    isOpen,
    searchQuery: inputValue,
    filteredItems,
    isLoading: listLoading && filteredItems.length === 0,
    isFetching: listLoading || isSearching,
    selectedIds: props.selectedIds,
    setSearchQuery,
    handleSelect,
    handleOpenChange
  };
}

export type ProductPickerHook = ReturnType<typeof useProductPicker>;
