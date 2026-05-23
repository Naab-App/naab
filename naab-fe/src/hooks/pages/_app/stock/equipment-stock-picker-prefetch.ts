import { queries as branchQueries } from '@/lib/convex/data/branches/queries';
import { queries as stockQueries } from '@/lib/convex/data/stock/queries';
import { type QueryClient } from '@tanstack/react-query';
import { prefetchConvexQuery } from '@/hooks/pages/_app/stock/stock-query-prefetch';
import { ALL_BRANCH_STOCK_SCOPE_VALUE } from '@/stores/stock-branch-scope';

export const EQUIPMENT_STOCK_PICKER_PAGE_SIZE = 250;

export function resolveStockProductPickerQueryBranchId(
  branchId: string
): string | undefined {
  if (!branchId || branchId === ALL_BRANCH_STOCK_SCOPE_VALUE) {
    return undefined;
  }

  return branchId;
}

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

  prefetchConvexQuery(queryClient, stockQueries.list({ page: 1, limit: 1 }));
  prefetchConvexQuery(
    queryClient,
    stockQueries.list({ ...scopedBase, limit: 1 })
  );
  prefetchConvexQuery(
    queryClient,
    stockQueries.list({
      ...scopedBase,
      limit: EQUIPMENT_STOCK_PICKER_PAGE_SIZE
    })
  );
}

export function prefetchRestockDialogWarmQueries(
  queryClient: QueryClient,
  pickerBranchHint: string
): void {
  prefetchConvexQuery(
    queryClient,
    branchQueries.list({ limit: 100, isActive: true })
  );
  prefetchConvexQuery(queryClient, stockQueries.list({ limit: 1 }));
  prefetchStockProductPickerConvexQueries(queryClient, pickerBranchHint, false);
}

export function prefetchEquipmentStockPickerQueries(
  queryClient: QueryClient,
  branchId: string
): void {
  if (!branchId) {
    return;
  }

  prefetchStockProductPickerConvexQueries(queryClient, branchId, true);
}
