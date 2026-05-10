import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

export const Route = createFileRoute('/_auth/select-clinic')({
  component: lazyRouteComponent(
    () => import('@/pages/_auth/select-clinic'),
    'SelectClinicPage'
  )
});
