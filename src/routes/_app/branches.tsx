import { preloadBranchesRoute } from '@/lib/routing/app-route-preloaders';
import { branchesSearchSchema } from '@/schemas/routes/_app/branches';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/branches')({
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) =>
    preloadBranchesRoute(context.queryClient, deps),
  component: lazyRouteComponent(
    () => import('@/pages/_app/branches'),
    'BranchesPage'
  ),
  validateSearch: branchesSearchSchema
});
