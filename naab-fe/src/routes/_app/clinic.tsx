import { clinicSearchSchema } from '@/schemas/routes/_app/clinic';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';
import { assertRoutePermission } from '@/utils/core/route-permission-gates';

export const Route = createFileRoute('/_app/clinic')({
  validateSearch: clinicSearchSchema,
  beforeLoad: async (options) => {
    await assertRoutePermission(options.context.queryClient, '/clinic');
  },
  component: lazyRouteComponent(
    () => import('@/pages/_app/clinic'),
    'ClinicPage'
  )
});
