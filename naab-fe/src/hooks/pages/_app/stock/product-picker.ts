import * as React from 'react';
import {
  type StockItemListItem,
  hooks as stockHooks
} from '@/lib/convex/data/stock';
import { useDebouncer } from '@tanstack/react-pacer';
import { SEARCH_INPUT_DEBOUNCE_MS } from '@/constants/common/search';
import { EQUIPMENT_STOCK_PICKER_PAGE_SIZE } from '@/hooks/pages/_app/stock/equipment-stock-picker-prefetch';
import { ALL_BRANCH_STOCK_SCOPE_VALUE } from '@/stores/stock-branch-scope';

interface ProductPickerPropsHook {
  branchId: string;
  selectedIds: Set<string>;
  onSelect: (item: StockItemListItem) => void;
  onRemove: (id: string) => void;
  excludeOutOfStock?: boolean;
}

export type ProductPickerEmptyReason =
  | 'noProducts'
  | 'noVisibleProducts'
  | 'noResults';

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
  const isAllBranchesScope = props.branchId === ALL_BRANCH_STOCK_SCOPE_VALUE;
  const queryBranchId = isAllBranchesScope
    ? undefined
    : props.branchId || undefined;

  const listParamsWithoutSearch = React.useMemo(
    () => ({
      page: 1,
      limit: EQUIPMENT_STOCK_PICKER_PAGE_SIZE,
      branchId: queryBranchId,
      ...(props.excludeOutOfStock ? { excludeOutOfStock: 'true' as const } : {})
    }),
    [props.excludeOutOfStock, queryBranchId]
  );
  const listParams = React.useMemo(
    () => ({
      ...listParamsWithoutSearch,
      search: debouncedSearch || undefined
    }),
    [debouncedSearch, listParamsWithoutSearch]
  );
  const stockListQuery = stockHooks.useGetStockItems(listParams, {
    enabled: isOpen && !!props.branchId
  });
  const allProductsCountQuery = stockHooks.useGetStockItems(
    { page: 1, limit: 1 },
    { enabled: isOpen && !!props.branchId }
  );
  const visibleProductsCountQuery = stockHooks.useGetStockItems(
    { ...listParamsWithoutSearch, limit: 1 },
    { enabled: isOpen && !!props.branchId }
  );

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
  const isCountLoading =
    allProductsCountQuery.isPending || visibleProductsCountQuery.isPending;
  const allProductsCount = allProductsCountQuery.data?.meta.total;
  const visibleProductsCount = visibleProductsCountQuery.data?.meta.total;
  const emptyReason: ProductPickerEmptyReason =
    allProductsCount === 0
      ? 'noProducts'
      : visibleProductsCount === 0
        ? 'noVisibleProducts'
        : 'noResults';

  return {
    isOpen,
    searchQuery: inputValue,
    filteredItems,
    isLoading: (listLoading || isCountLoading) && filteredItems.length === 0,
    isFetching: listLoading || isSearching,
    emptyReason,
    selectedIds: props.selectedIds,
    setSearchQuery,
    handleSelect,
    handleOpenChange
  };
}

export type ProductPickerHook = ReturnType<typeof useProductPicker>;
