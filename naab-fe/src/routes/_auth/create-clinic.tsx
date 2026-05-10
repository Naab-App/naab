import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

export const Route = createFileRoute('/_auth/create-clinic')({
  component: lazyRouteComponent(
    () => import('@/pages/_auth/create-clinic'),
    'CreateClinicPage'
  )
});
