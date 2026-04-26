import { preloadPatientsRoute } from '@/lib/routing/app-route-preloaders';
import { patientsSearchSchema } from '@/schemas/routes/_app/patients';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/patients')({
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) =>
    preloadPatientsRoute(context.queryClient, deps),
  component: lazyRouteComponent(
    () => import('@/pages/_app/patients'),
    'PatientsPage'
  ),
  validateSearch: patientsSearchSchema
});
