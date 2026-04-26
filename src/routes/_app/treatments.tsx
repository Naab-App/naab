import { preloadTreatmentsRoute } from '@/lib/routing/app-route-preloaders';
import { treatmentsSearchSchema } from '@/schemas/routes/_app/treatments';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/treatments')({
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) =>
    preloadTreatmentsRoute(context.queryClient, deps),
  component: lazyRouteComponent(
    () => import('@/pages/_app/treatments'),
    'TreatmentsPage'
  ),
  validateSearch: treatmentsSearchSchema
});
