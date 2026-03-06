import { prescriptionsSearchSchema } from '@/schemas/routes/_app/prescriptions';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';
import { loader } from '@/utils/pages/_app/prescriptions';

export const Route = createFileRoute('/_app/medicines')({
  loader,
  component: lazyRouteComponent(
    () => import('@/pages/_app/prescriptions'),
    'PrescriptionsPage'
  ),
  validateSearch: prescriptionsSearchSchema
});
