import * as React from 'react';
import {
  type StockItemListItem,
  hooks as stockHooks
} from '@/lib/convex/data/stock';
import { useDebouncer } from '@tanstack/react-pacer';
import { SEARCH_INPUT_DEBOUNCE_MS } from '@/constants/common/search';
import {
  EQUIPMENT_STOCK_PICKER_PAGE_SIZE,
  resolveStockProductPickerQueryBranchId
} from '@/hooks/pages/_app/stock/equipment-stock-picker-prefetch';

interface ProductPickerPropsHook {
  branchId: string;
  selectedIds: Set<string>;
  onSelect: (item: StockItemListItem) => void;
  onRemove: (id: string) => void;
  excludeOutOfStock?: boolean;
}

type ProductPickerEmptyReason =
  | 'noProducts'
  | 'noVisibleProducts'
  | 'noResults';

function buildStockListParams(options: {
  queryBranchId: string | undefined;
  excludeOutOfStock: boolean;
  search?: string;
}) {
  return {
    page: 1,
    limit: EQUIPMENT_STOCK_PICKER_PAGE_SIZE,
    branchId: options.queryBranchId,
    search: options.search || undefined,
    ...(options.excludeOutOfStock ? { excludeOutOfStock: 'true' as const } : {})
  };
}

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
  const queryBranchId = resolveStockProductPickerQueryBranchId(props.branchId);
  const excludeOutOfStock = props.excludeOutOfStock ?? false;
  const isPickerEnabled = isOpen && !!props.branchId;

  const listParamsWithoutSearch = React.useMemo(
    () =>
      buildStockListParams({
        queryBranchId,
        excludeOutOfStock
      }),
    [excludeOutOfStock, queryBranchId]
  );
  const listParams = React.useMemo(
    () =>
      buildStockListParams({
        queryBranchId,
        excludeOutOfStock,
        search: debouncedSearch
      }),
    [debouncedSearch, excludeOutOfStock, queryBranchId]
  );
  const stockListQuery = stockHooks.useGetStockItems(listParams, {
    enabled: isPickerEnabled
  });
  const allProductsCountQuery = stockHooks.useGetStockItems(
    { page: 1, limit: 1 },
    { enabled: isPickerEnabled }
  );
  const visibleProductsCountQuery = stockHooks.useGetStockItems(
    { ...listParamsWithoutSearch, limit: 1 },
    { enabled: isPickerEnabled }
  );

  const filteredItems = React.useMemo(() => {
    const rows = stockListQuery.data?.data ?? [];
    if (!excludeOutOfStock) {
      return rows;
    }

    return rows.filter((item) => Math.floor(Number(item.quantity ?? 0)) > 0);
  }, [excludeOutOfStock, stockListQuery.data?.data]);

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
  const listLoading = isPickerEnabled && stockListQuery.isPending;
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
