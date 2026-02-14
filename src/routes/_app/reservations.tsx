import { reservationsSearchSchema } from '@/schemas/routes/_app/reservations';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';
import { loader } from '@/utils/pages/_app/reservations';

export const Route = createFileRoute('/_app/reservations')({
  loaderDeps: ({ search }) => ({
    dentistId: search.dentistId ?? null
  }),
  loader: (ctx) => loader(ctx),
  component: lazyRouteComponent(
    () => import('@/pages/_app/reservations'),
    'ReservationsPage'
  ),
  validateSearch: reservationsSearchSchema
});
