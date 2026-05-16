import { STALE_TIME } from '@/lib/convex/query-timing';
import { salesSearchSchema } from '@/schemas/routes/_app/sales';
import { createFileRoute } from '@tanstack/react-router';
import { SalesPage } from '@/pages/_app/sales';
import { assertRoutePermission } from '@/utils/core/route-permission-gates';
import {
  createStaticRouteDataLoader,
  staticRouteDataLoaderDeps
} from '@/utils/core/route-data-warmup';

export const Route = createFileRoute('/_app/sales')({
  staleTime: STALE_TIME.DEFAULT,
  beforeLoad: async (options) => {
    await assertRoutePermission(options.context.queryClient, '/sales');
  },
  component: SalesPage,
  loader: createStaticRouteDataLoader('/sales'),
  loaderDeps: staticRouteDataLoaderDeps,
  validateSearch: salesSearchSchema
});
