import { api } from '@/api';
import {
  ensureQueryDataWithRevalidation,
  getCachedAppData,
  prefetchQueries
} from '@/utils/core/route-guards';
import { runLoaderPrefetchPlan } from '@/utils/core/loader-prefetch';

export interface StockLoaderDeps {
  branchId?: string;
}

function prefetchStockList(
  permissionsData: ReturnType<typeof getCachedAppData>['permissionsData'],
  branchId: string
) {
  return prefetchQueries(permissionsData, [
    [
      null,
      api.stock.queryOptions.list({
        branchId
      })
    ]
  ]);
}

export async function loader(ctx: { deps: StockLoaderDeps }): Promise<void> {
  const { permissionsData } = getCachedAppData();
  const branchesPromise = ensureQueryDataWithRevalidation(
    api.branches.queryOptions.list({ isActive: true })
  );

  if (ctx.deps.branchId) {
    const stockPrefetchPromise = prefetchStockList(
      permissionsData,
      ctx.deps.branchId
    );

    await runLoaderPrefetchPlan({
      critical: [branchesPromise, stockPrefetchPromise] as const
    });

    return;
  }

  const branchesData = await branchesPromise;

  const branches = branchesData?.data ?? [];
  const mainBranch = branches.find((b) => b.isMain);
  const defaultBranchId = mainBranch?.id ?? branches[0]?.id;

  if (defaultBranchId) {
    await prefetchStockList(permissionsData, defaultBranchId);
  }
}
