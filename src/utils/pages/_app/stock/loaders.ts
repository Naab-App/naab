import { api } from '@/api';
import {
  ensureQueryDataWithRevalidation,
  getCachedAppData,
  prefetchQueries,
  shouldShowInitialSkeletonForQueries
} from '@/utils/core/route-guards';

export interface StockLoaderDeps {
  branchId?: string;
}

export async function loader(ctx: { deps: StockLoaderDeps }) {
  const { permissionsData } = getCachedAppData();
  const branchesData = await ensureQueryDataWithRevalidation(
    api.branches.queryOptions.list({ isActive: true })
  );

  const branches = branchesData?.data ?? [];
  const mainBranch = branches.find((b) => b.isMain);
  const defaultBranchId =
    ctx.deps.branchId ?? mainBranch?.id ?? branches[0]?.id;
  const stockQuery = defaultBranchId
    ? api.stock.queryOptions.list({
        branchId: defaultBranchId
      })
    : null;
  const showInitialSkeleton = stockQuery
    ? shouldShowInitialSkeletonForQueries(stockQuery)
    : false;

  if (defaultBranchId) {
    await prefetchQueries(permissionsData, [
      [
        null,
        api.stock.queryOptions.list({
          branchId: defaultBranchId
        })
      ]
    ]);
  }

  return { showInitialSkeleton };
}
