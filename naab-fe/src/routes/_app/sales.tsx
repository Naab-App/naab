import { salesSearchSchema } from '@/schemas/routes/_app/sales';
import { createFileRoute } from '@tanstack/react-router';
import { SalesPage } from '@/pages/_app/sales';
// import { createAppTableRouteLoader } from '@/utils/core/loaders/create-app-table-route-loader';
import { assertRoutePermission } from '@/utils/core/permissions/route-permission-gates';

export const Route = createFileRoute('/_app/sales')({
  beforeLoad: async (options) => {
    await assertRoutePermission(options.context.queryClient, '/sales');
  },
  // loader: createAppTableRouteLoader('/sales'),
  component: SalesPage,
  validateSearch: salesSearchSchema
});
