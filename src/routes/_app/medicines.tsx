import { preloadMedicinesRoute } from '@/lib/routing/app-route-preloaders';
import { medicinesSearchSchema } from '@/schemas/routes/_app/medicines';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/medicines')({
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) =>
    preloadMedicinesRoute(context.queryClient, deps),
  component: lazyRouteComponent(
    () => import('@/pages/_app/medicines'),
    'MedicinesPage'
  ),
  validateSearch: medicinesSearchSchema
});
