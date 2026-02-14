import { reservationsSearchSchema } from '@/schemas/routes/_app/reservations';
import { createFileRoute } from '@tanstack/react-router';
import { ReservationsPage } from '@/pages/_app/reservations';
import { loader } from '@/utils/pages/_app/reservations';

export const Route = createFileRoute('/_app/reservations')({
  loaderDeps: ({ search }) => ({
    dentistId: search.dentistId ?? null
  }),
  loader: (ctx) => loader(ctx),
  component: ReservationsPage,
  validateSearch: reservationsSearchSchema
});
