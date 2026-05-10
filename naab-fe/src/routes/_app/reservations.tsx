import { reservationsSearchSchema } from '@/schemas/routes/_app/reservations';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/reservations')({
  component: lazyRouteComponent(
    () => import('@/pages/_app/reservations'),
    'ReservationsPage'
  ),
  validateSearch: reservationsSearchSchema
});
