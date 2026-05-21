import { clinicSearchSchema } from '@/schemas/routes/_app/clinic';
import { createFileRoute } from '@tanstack/react-router';
import { ClinicPage } from '@/pages/_app/clinic';
// import { createAppTableRouteLoader } from '@/utils/core/loaders/create-app-table-route-loader';
import { assertRoutePermission } from '@/utils/core/permissions/route-permission-gates';

export const Route = createFileRoute('/_app/clinic')({
  validateSearch: clinicSearchSchema,
  beforeLoad: async (options) => {
    await assertRoutePermission(options.context.queryClient, '/clinic');
  },
  // loader: createAppTableRouteLoader('/clinic'),
  component: ClinicPage
});
