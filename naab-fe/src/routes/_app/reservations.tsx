import { reservationsSearchSchema } from '@/schemas/routes/_app/reservations';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/reservations')({
  component: lazyRouteComponent(
    () => import('@/components/core/reservations-route-placeholder'),
    'ReservationsRoutePlaceholder'
  ),
  validateSearch: reservationsSearchSchema
});
