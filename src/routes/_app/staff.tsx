import { preloadStaffRoute } from '@/lib/routing/app-route-preloaders';
import { staffSearchSchema } from '@/schemas/routes/_app/staff';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/staff')({
  loader: ({ context }) => preloadStaffRoute(context.queryClient),
  component: lazyRouteComponent(
    () => import('@/pages/_app/staff'),
    'StaffPage'
  ),
  validateSearch: staffSearchSchema
});
