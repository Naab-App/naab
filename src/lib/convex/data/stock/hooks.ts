import { api as convexApi } from '@/lib/convex/api';
import type { MutationCallbacks } from '@/lib/convex/data/mutation-callbacks';
import { queries as stockQueries } from '@/lib/convex/data/stock/queries';
import type {
  AddBranchStockRequest,
  AddBranchStockResponse,
  BulkRestockRequest,
  BulkRestockResponse,
  CreateStockItemRequest,
  CreateStockItemResponse,
  DeleteStockItemResponse,
  GenerateStockUploadUrlResponse,
  GetStockItemsQueryParams,
  StockQueryOptions,
  UpdateBranchStockRequest,
  UpdateBranchStockResponse,
  UpdateStockItemRequest,
  UpdateStockItemResponse
} from '@/lib/convex/data/stock/types';
import {
  useMutation as useConvexMutation,
  useConvexMutationRequest
} from '@/lib/convex/hooks';
import { castConvexArgs } from '@/lib/convex/ids';
import { useQuery } from '@tanstack/react-query';
import type { FunctionArgs } from 'convex/server';

export const hooks = {
  useGetStockItems: (
    params?: GetStockItemsQueryParams,
    options?: StockQueryOptions
  ) => {
    const query = useQuery({
      ...stockQueries.list(params, options?.enabled)
    });

    return {
      ...query,
      isPending: (options?.enabled ?? true) && query.isPending
    };
  },

  useGetStockItem: (stockItemId: string, options?: StockQueryOptions) => {
    const isEnabled = !!stockItemId && (options?.enabled ?? true);
    const query = useQuery({
      ...stockQueries.detail(stockItemId, isEnabled)
    });

    return {
      ...query,
      isPending: isEnabled && query.isPending
    };
  },

  useGetBranchStocks: (stockItemId: string, options?: StockQueryOptions) => {
    const isEnabled = !!stockItemId && (options?.enabled ?? true);
    const query = useQuery({
      ...stockQueries.branchStocks(stockItemId, isEnabled)
    });

    return {
      ...query,
      isPending: isEnabled && query.isPending
    };
  },

  useGetStockCategories: (options?: StockQueryOptions) => {
    const query = useQuery({
      ...stockQueries.categories(undefined, options?.enabled)
    });

    return {
      ...query,
      isPending: (options?.enabled ?? true) && query.isPending
    };
  },

  useGetStockVendors: (options?: StockQueryOptions) => {
    const query = useQuery({
      ...stockQueries.vendors(undefined, options?.enabled)
    });

    return {
      ...query,
      isPending: (options?.enabled ?? true) && query.isPending
    };
  },

  useGenerateStockUploadUrl: (
    options?: MutationCallbacks<GenerateStockUploadUrlResponse, void, void>
  ) => {
    const generateUploadUrl = useConvexMutation(
      convexApi.stockItems.generateUploadUrlForActiveClinic
    );

    return useConvexMutationRequest({
      mutation: () => generateUploadUrl({}),
      ...options
    });
  },

  useCreateStockItem: (
    options?: MutationCallbacks<
      CreateStockItemResponse,
      CreateStockItemRequest,
      void
    >
  ) => {
    const createStockItem = useConvexMutation(
      convexApi.stockItems.createForActiveClinic
    );

    return useConvexMutationRequest({
      mutation: (body: CreateStockItemRequest) =>
        createStockItem(
          castConvexArgs<
            FunctionArgs<typeof convexApi.stockItems.createForActiveClinic>
          >(body)
        ),
      ...options
    });
  },

  useUpdateStockItem: (
    options?: MutationCallbacks<
      UpdateStockItemResponse,
      { stockItemId: string; body: UpdateStockItemRequest },
      void
    >
  ) => {
    const updateStockItem = useConvexMutation(
      convexApi.stockItems.updateForActiveClinic
    );

    return useConvexMutationRequest({
      mutation: ({ stockItemId, body }) =>
        updateStockItem(
          castConvexArgs<
            FunctionArgs<typeof convexApi.stockItems.updateForActiveClinic>
          >({
            stockItemId,
            ...body
          })
        ),
      ...options
    });
  },

  useDeleteStockItem: (
    options?: MutationCallbacks<DeleteStockItemResponse, string, void>
  ) => {
    const deleteStockItem = useConvexMutation(
      convexApi.stockItems.removeForActiveClinic
    );

    return useConvexMutationRequest({
      mutation: (stockItemId: string) => deleteStockItem({ stockItemId }),
      ...options
    });
  },

  useAddBranchStock: (
    options?: MutationCallbacks<
      AddBranchStockResponse,
      { stockItemId: string; body: AddBranchStockRequest },
      void
    >
  ) => {
    const addBranchStock = useConvexMutation(
      convexApi.stockItems.addBranchStockForActiveClinic
    );

    return useConvexMutationRequest({
      mutation: ({ stockItemId, body }) =>
        addBranchStock({
          stockItemId,
          ...body
        }),
      ...options
    });
  },

  useUpdateBranchStock: (
    options?: MutationCallbacks<
      UpdateBranchStockResponse,
      { stockItemId: string; branchId: string; body: UpdateBranchStockRequest },
      void
    >
  ) => {
    const updateBranchStock = useConvexMutation(
      convexApi.stockItems.updateBranchStockForActiveClinic
    );

    return useConvexMutationRequest({
      mutation: ({ stockItemId, branchId, body }) =>
        updateBranchStock({
          stockItemId,
          branchId,
          ...body
        }),
      ...options
    });
  },

  useBulkRestock: (
    options?: MutationCallbacks<BulkRestockResponse, BulkRestockRequest, void>
  ) => {
    const bulkRestock = useConvexMutation(
      convexApi.stockItems.bulkRestockForActiveClinic
    );

    return useConvexMutationRequest({
      mutation: (body: BulkRestockRequest) => bulkRestock(body),
      ...options
    });
  }
};

export const stock = hooks;
