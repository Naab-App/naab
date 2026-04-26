import { preloadReservationsRoute } from '@/lib/routing/app-route-preloaders';
import { reservationsSearchSchema } from '@/schemas/routes/_app/reservations';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/reservations')({
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) =>
    preloadReservationsRoute(context.queryClient, deps),
  component: lazyRouteComponent(
    () => import('@/pages/_app/reservations'),
    'ReservationsPage'
  ),
  validateSearch: reservationsSearchSchema
});
