import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';
import { loader } from '@/utils/pages/_app/dashboard';

export const Route = createFileRoute('/_app/dashboard')({
  loader,
  component: lazyRouteComponent(
    () => import('@/pages/_app/dashboard'),
    'DashboardPage'
  )
});
