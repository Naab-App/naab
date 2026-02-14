import { api } from '@/api';
import { queryClient } from '@/integrations/tanstack-query/root-provider';
import { getCachedAppData, prefetchQueries } from '@/utils/core/route-guards';

export interface StockLoaderDeps {
  branchId?: string;
}

export async function loader(ctx: { deps: StockLoaderDeps }): Promise<void> {
  const { permissionsData } = getCachedAppData();
  const branchesData = await queryClient.ensureQueryData(
    api.branches.queryOptions.list({ isActive: true })
  );

  const branches = branchesData?.data ?? [];
  const mainBranch = branches.find((b) => b.isMain);
  const defaultBranchId =
    ctx.deps.branchId ?? mainBranch?.id ?? branches[0]?.id;

  if (defaultBranchId) {
    await prefetchQueries(permissionsData, [
      [
        null,
        api.stock.queryOptions.list({
          branchId: defaultBranchId,
          page: 1,
          limit: 10
        })
      ]
    ]);
  }
}
