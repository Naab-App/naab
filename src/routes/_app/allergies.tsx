import { preloadAllergiesRoute } from '@/lib/routing/app-route-preloaders';
import { allergiesSearchSchema } from '@/schemas/routes/_app/allergies';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/allergies')({
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) =>
    preloadAllergiesRoute(context.queryClient, deps),
  component: lazyRouteComponent(
    () => import('@/pages/_app/allergies'),
    'AllergiesPage'
  ),
  validateSearch: allergiesSearchSchema
});
