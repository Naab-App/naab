import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

export const Route = createFileRoute('/_auth/setup-status')({
  component: lazyRouteComponent(
    () => import('@/pages/_auth/setup-status'),
    'SetupStatusPage'
  )
});
