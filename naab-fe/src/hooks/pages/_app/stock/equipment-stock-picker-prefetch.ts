import { queries as branchQueries } from '@/lib/convex/data/branches/queries';
import { queries as stockQueries } from '@/lib/convex/data/stock/queries';
import { type QueryClient } from '@tanstack/react-query';
import { ALL_BRANCH_STOCK_SCOPE_VALUE } from '@/stores/stock-branch-scope';

type PrefetchQueryArg = Parameters<QueryClient['prefetchQuery']>[0];

/** Page size must stay aligned with `useProductPicker`. */
export const EQUIPMENT_STOCK_PICKER_PAGE_SIZE = 250;

function prefetchQuery(queryClient: QueryClient, options: unknown): void {
  void queryClient
    .prefetchQuery(options as PrefetchQueryArg)
    .catch(() => undefined);
}

function resolveStockProductPickerQueryBranchId(
  branchId: string
): string | undefined {
  if (!branchId || branchId === ALL_BRANCH_STOCK_SCOPE_VALUE) {
    return undefined;
  }

  return branchId;
}

/**
 * Warms Convex list query keys used by `useProductPicker` for clinic-wide totals,
 * scoped totals, and the first page list (matches default empty search).
 */
export function prefetchStockProductPickerConvexQueries(
  queryClient: QueryClient,
  branchId: string,
  excludeOutOfStock: boolean
): void {
  const queryBranchId = resolveStockProductPickerQueryBranchId(branchId);
  const scopedBase = {
    page: 1 as const,
    ...(queryBranchId ? { branchId: queryBranchId } : {}),
    ...(excludeOutOfStock ? { excludeOutOfStock: 'true' as const } : {})
  };

  prefetchQuery(queryClient, stockQueries.list({ page: 1, limit: 1 }));
  prefetchQuery(queryClient, stockQueries.list({ ...scopedBase, limit: 1 }));
  prefetchQuery(
    queryClient,
    stockQueries.list({
      ...scopedBase,
      limit: EQUIPMENT_STOCK_PICKER_PAGE_SIZE
    })
  );
}

/** Same query key as `useRestockDialog` catalog (`useGetStockItems({ limit: 1 })`). */
function prefetchRestockDialogCatalogCount(queryClient: QueryClient): void {
  prefetchQuery(queryClient, stockQueries.list({ limit: 1 }));
}

export function prefetchRestockDialogWarmQueries(
  queryClient: QueryClient,
  pickerBranchHint: string
): void {
  prefetchQuery(
    queryClient,
    branchQueries.list({ limit: 100, isActive: true })
  );
  prefetchRestockDialogCatalogCount(queryClient);
  prefetchStockProductPickerConvexQueries(queryClient, pickerBranchHint, false);
}

/** Patient visit equipment picker (`excludeOutOfStock: true`, concrete branch). */
export function prefetchEquipmentStockPickerQueries(
  queryClient: QueryClient,
  branchId: string
): void {
  if (!branchId) {
    return;
  }

  prefetchStockProductPickerConvexQueries(queryClient, branchId, true);
}
