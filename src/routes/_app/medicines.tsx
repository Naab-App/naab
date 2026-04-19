import { prescriptionsSearchSchema } from '@/schemas/routes/_app/prescriptions';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/medicines')({
  component: lazyRouteComponent(
    () => import('@/pages/_app/prescriptions'),
    'PrescriptionsPage'
  ),
  validateSearch: prescriptionsSearchSchema
});
