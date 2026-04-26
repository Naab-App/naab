import { preloadFamiliesRoute } from '@/lib/routing/app-route-preloaders';
import { familiesSearchSchema } from '@/schemas/routes/_app/families';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/families')({
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) =>
    preloadFamiliesRoute(context.queryClient, deps),
  component: lazyRouteComponent(
    () => import('@/pages/_app/families'),
    'FamiliesPage'
  ),
  validateSearch: familiesSearchSchema
});
