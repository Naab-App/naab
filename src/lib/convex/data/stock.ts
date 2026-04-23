import { useMemo, useRef } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import type {
  AddBranchStockRequest,
  AddBranchStockResponse,
  BranchStockListResponse,
  BulkRestockRequest,
  BulkRestockResponse,
  CategoriesResponse,
  CreateStockItemRequest,
  CreateStockItemResponse,
  GetStockItemsQueryParams,
  StockItemListResponse,
  StockItemResponse,
  StockQueryOptions,
  UpdateBranchStockRequest,
  UpdateBranchStockResponse,
  UpdateStockItemRequest,
  UpdateStockItemResponse,
  VendorsResponse
} from '@/lib/convex/api';
import { castConvexArgs } from '@/lib/convex/cast-convex-args';
import {
  useMutation as useConvexMutation,
  useQuery as useConvexQuery
} from '@/lib/convex/convex-react-bindings';
import type { MutationCallbacks } from '@/lib/convex/data/mutation-callbacks';
import { stripPreviewFields } from '@/lib/convex/data/requests/stock';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { useConvexMutationRequest } from '@/lib/convex/use-convex-mutation-request';
import type { FunctionArgs } from 'convex/server';

interface InfiniteData<T> {
  pages: T[];
  pageParams: unknown[];
}

function resolveStockQueryEnabled(
  convexAuthedQuerySkip: boolean,
  enabled: unknown
) {
  return enabled === false ? false : !convexAuthedQuerySkip;
}

export const hooks = {
  useGetStockItems: (
    params?: GetStockItemsQueryParams,
    options?: StockQueryOptions
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const previousDataRef = useRef<StockItemListResponse | undefined>(
      undefined
    );
    const { enabled, ...rest } = options ?? {};
    const isEnabled = resolveStockQueryEnabled(convexAuthedQuerySkip, enabled);
    const normalizedParams = params ?? {};
    const liveList = useConvexQuery(
      convexApi.stockItems.listPageForActiveClinic,
      isEnabled ? normalizedParams : 'skip'
    );

    if (liveList !== undefined) {
      previousDataRef.current = liveList as StockItemListResponse;
    }

    const data =
      liveList !== undefined
        ? (liveList as StockItemListResponse)
        : convexAuthedQuerySkip
          ? previousDataRef.current
          : undefined;
    const isLoading =
      isEnabled && (convexAuthedQuerySkip || (isEnabled && data === undefined));

    return {
      data,
      isLoading,
      ...rest
    };
  },

  useInfiniteStockItems: (
    params?: Omit<GetStockItemsQueryParams, 'page'>,
    options?: { enabled?: boolean; limit?: number }
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const limit = options?.limit ?? 250;
    const queryParams = useMemo(
      () => ({ ...(params ?? {}), page: 1, limit }),
      [limit, params]
    );
    const isEnabled = resolveStockQueryEnabled(
      convexAuthedQuerySkip,
      options?.enabled
    );
    const liveList = useConvexQuery(
      convexApi.stockItems.listPageForActiveClinic,
      isEnabled ? queryParams : 'skip'
    );

    const data = useMemo(() => {
      if (!liveList) {
        return undefined;
      }

      return {
        pages: [liveList],
        pageParams: [1]
      } satisfies InfiniteData<StockItemListResponse>;
    }, [liveList]);

    const isLoading =
      isEnabled && (convexAuthedQuerySkip || liveList === undefined);

    return {
      data,
      isLoading,
      fetchNextPage: async () => undefined,
      hasNextPage: false,
      isLoadingNextPage: false
    };
  },

  useGetStockItem: (stockItemId: string, options?: StockQueryOptions) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const previousDataRef = useRef<StockItemResponse | undefined>(undefined);
    const { enabled, ...rest } = options ?? {};
    const isEnabled =
      Boolean(stockItemId) &&
      resolveStockQueryEnabled(convexAuthedQuerySkip, enabled);
    const liveStockItem = useConvexQuery(
      convexApi.stockItems.getForActiveClinic,
      isEnabled ? { stockItemId } : 'skip'
    );

    if (liveStockItem !== undefined) {
      previousDataRef.current = liveStockItem as StockItemResponse;
    }

    const data =
      liveStockItem !== undefined
        ? (liveStockItem as StockItemResponse)
        : convexAuthedQuerySkip
          ? previousDataRef.current
          : undefined;
    const isLoading =
      isEnabled && (convexAuthedQuerySkip || (isEnabled && data === undefined));

    return {
      data,
      isLoading,
      ...rest
    };
  },

  useCreateStockItem: (
    options?: MutationCallbacks<CreateStockItemResponse, CreateStockItemRequest>
  ) => {
    const createStockItem = useConvexMutation(
      convexApi.stockItems.createForActiveClinic
    );

    return useConvexMutationRequest({
      mutation: (body: CreateStockItemRequest) =>
        createStockItem(
          castConvexArgs<
            FunctionArgs<typeof convexApi.stockItems.createForActiveClinic>
          >(stripPreviewFields(body))
        ),
      ...options
    });
  },

  useUpdateStockItem: (
    options?: MutationCallbacks<
      UpdateStockItemResponse,
      { stockItemId: string; body: UpdateStockItemRequest }
    >
  ) => {
    const updateStockItem = useConvexMutation(
      convexApi.stockItems.updateForActiveClinic
    );

    return useConvexMutationRequest({
      mutation: ({
        stockItemId,
        body
      }: {
        stockItemId: string;
        body: UpdateStockItemRequest;
      }) =>
        updateStockItem(
          castConvexArgs<
            FunctionArgs<typeof convexApi.stockItems.updateForActiveClinic>
          >({
            stockItemId,
            ...stripPreviewFields(body)
          })
        ),
      ...options
    });
  },

  useDeleteStockItem: (
    options?: MutationCallbacks<{ stockItemId: string }, string>
  ) => {
    const deleteStockItem = useConvexMutation(
      convexApi.stockItems.removeForActiveClinic
    );

    return useConvexMutationRequest({
      mutation: (stockItemId: string) =>
        deleteStockItem(
          castConvexArgs<
            FunctionArgs<typeof convexApi.stockItems.removeForActiveClinic>
          >({ stockItemId })
        ),
      ...options
    });
  },

  useGetBranchStocks: (stockItemId: string, options?: StockQueryOptions) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const previousDataRef = useRef<BranchStockListResponse | undefined>(
      undefined
    );
    const { enabled, ...rest } = options ?? {};
    const isEnabled =
      Boolean(stockItemId) &&
      resolveStockQueryEnabled(convexAuthedQuerySkip, enabled);
    const liveBranchStocks = useConvexQuery(
      convexApi.stockItems.getBranchStocksForActiveClinic,
      isEnabled ? { stockItemId } : 'skip'
    );

    if (liveBranchStocks !== undefined) {
      previousDataRef.current = liveBranchStocks as BranchStockListResponse;
    }

    const data =
      liveBranchStocks !== undefined
        ? (liveBranchStocks as BranchStockListResponse)
        : convexAuthedQuerySkip
          ? previousDataRef.current
          : undefined;
    const isLoading =
      isEnabled && (convexAuthedQuerySkip || (isEnabled && data === undefined));

    return {
      data,
      isLoading,
      ...rest
    };
  },

  useAddBranchStock: (
    options?: MutationCallbacks<
      AddBranchStockResponse,
      { stockItemId: string; body: AddBranchStockRequest }
    >
  ) => {
    const addBranchStock = useConvexMutation(
      convexApi.stockItems.addBranchStockForActiveClinic
    );

    return useConvexMutationRequest({
      mutation: ({
        stockItemId,
        body
      }: {
        stockItemId: string;
        body: AddBranchStockRequest;
      }) =>
        addBranchStock(
          castConvexArgs<
            FunctionArgs<
              typeof convexApi.stockItems.addBranchStockForActiveClinic
            >
          >({
            stockItemId,
            branchId: body.branchId,
            quantity: body.quantity
          })
        ),
      ...options
    });
  },

  useUpdateBranchStock: (
    options?: MutationCallbacks<
      UpdateBranchStockResponse,
      { stockItemId: string; branchId: string; body: UpdateBranchStockRequest }
    >
  ) => {
    const updateBranchStock = useConvexMutation(
      convexApi.stockItems.updateBranchStockForActiveClinic
    );

    return useConvexMutationRequest({
      mutation: ({
        stockItemId,
        branchId,
        body
      }: {
        stockItemId: string;
        branchId: string;
        body: UpdateBranchStockRequest;
      }) =>
        updateBranchStock(
          castConvexArgs<
            FunctionArgs<
              typeof convexApi.stockItems.updateBranchStockForActiveClinic
            >
          >({
            stockItemId,
            branchId,
            quantity: body.quantity
          })
        ),
      ...options
    });
  },

  useBulkRestock: (
    options?: MutationCallbacks<BulkRestockResponse, BulkRestockRequest>
  ) => {
    const bulkRestock = useConvexMutation(
      convexApi.stockItems.bulkRestockForActiveClinic
    );

    return useConvexMutationRequest({
      mutation: (body: BulkRestockRequest) =>
        bulkRestock(
          castConvexArgs<
            FunctionArgs<typeof convexApi.stockItems.bulkRestockForActiveClinic>
          >(body)
        ),
      ...options
    });
  },

  useGetStockCategories: (options?: StockQueryOptions) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const previousDataRef = useRef<CategoriesResponse | undefined>(undefined);
    const { enabled, ...rest } = options ?? {};
    const isEnabled = resolveStockQueryEnabled(convexAuthedQuerySkip, enabled);
    const liveCategories = useConvexQuery(
      convexApi.stockItems.listCategoriesForActiveClinic,
      isEnabled ? {} : 'skip'
    );

    if (liveCategories !== undefined) {
      previousDataRef.current = liveCategories as CategoriesResponse;
    }

    const data =
      liveCategories !== undefined
        ? (liveCategories as CategoriesResponse)
        : convexAuthedQuerySkip
          ? previousDataRef.current
          : undefined;
    const isLoading =
      isEnabled && (convexAuthedQuerySkip || (isEnabled && data === undefined));

    return {
      data,
      isLoading,
      ...rest
    };
  },

  useGetStockVendors: (options?: StockQueryOptions) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const previousDataRef = useRef<VendorsResponse | undefined>(undefined);
    const { enabled, ...rest } = options ?? {};
    const isEnabled = resolveStockQueryEnabled(convexAuthedQuerySkip, enabled);
    const liveVendors = useConvexQuery(
      convexApi.stockItems.listVendorsForActiveClinic,
      isEnabled ? {} : 'skip'
    );

    if (liveVendors !== undefined) {
      previousDataRef.current = liveVendors as VendorsResponse;
    }

    const data =
      liveVendors !== undefined
        ? (liveVendors as VendorsResponse)
        : convexAuthedQuerySkip
          ? previousDataRef.current
          : undefined;
    const isLoading =
      isEnabled && (convexAuthedQuerySkip || (isEnabled && data === undefined));

    return {
      data,
      isLoading,
      ...rest
    };
  }
};

export const stock = hooks;
