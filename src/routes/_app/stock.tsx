import { api } from '@/api';
import { queryClient } from '@/integrations/tanstack-query/root-provider';
import { stockSearchSchema } from '@/schemas/routes/_app/stock';
import { createFileRoute } from '@tanstack/react-router';

import { StockPage } from '@/pages/_app/stock';
import { withRouteErrorHandling } from '@/utils/common';

export const Route = createFileRoute('/_app/stock')({
  validateSearch: stockSearchSchema,
  loaderDeps: ({ search }) => ({
    branchId: search.branchId
  }),
  loader: withRouteErrorHandling<{ deps: { branchId?: string } }>(
    async ({ deps }) => {
      const branchesData = await queryClient.ensureQueryData(
        api.branches.queryOptions.list({ isActive: true })
      );

      const branches = branchesData?.data ?? [];
      const mainBranch = branches.find((b) => b.isMain);
      const defaultBranchId =
        deps.branchId ?? mainBranch?.id ?? branches[0]?.id;

      if (defaultBranchId) {
        await queryClient.ensureQueryData(
          api.stock.queryOptions.list({
            branchId: defaultBranchId,
            page: 1,
            limit: 10
          })
        );
      }
    }
  ),
  component: StockPage
});
