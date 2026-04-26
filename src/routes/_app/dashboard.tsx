import { preloadDashboardRoute } from '@/lib/routing/app-route-preloaders';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/dashboard')({
  loader: ({ context }) => preloadDashboardRoute(context.queryClient),
  component: lazyRouteComponent(
    () => import('@/pages/_app/dashboard'),
    'DashboardPage'
  )
});
