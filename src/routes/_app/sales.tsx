import { STALE_TIME } from '@/lib/convex/query-timing';
import { salesSearchSchema } from '@/schemas/routes/_app/sales';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';
import { assertRoutePermission } from '@/utils/core/route-permission-gates';

export const Route = createFileRoute('/_app/sales')({
  staleTime: STALE_TIME.DEFAULT,
  beforeLoad: async (options) => {
    await assertRoutePermission(options.context.queryClient, '/sales');
  },
  component: lazyRouteComponent(
    () => import('@/pages/_app/sales'),
    'SalesPage'
  ),
  validateSearch: salesSearchSchema
});
