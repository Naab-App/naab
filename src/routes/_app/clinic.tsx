import { preloadClinicRoute } from '@/lib/routing/app-route-preloaders';
import { clinicSearchSchema } from '@/schemas/routes/_app/clinic';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/clinic')({
  validateSearch: clinicSearchSchema,
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) => preloadClinicRoute(context.queryClient, deps),
  component: lazyRouteComponent(
    () => import('@/pages/_app/clinic'),
    'ClinicPage'
  )
});
