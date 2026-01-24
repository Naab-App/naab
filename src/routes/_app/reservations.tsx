import { appointmentsByDateQueryOptions } from '@/api/appointments/query-options';
import { dentistsListQueryOptions } from '@/api/dentists/query-options';
import { reservationsSearchSchema } from '@/schemas/routes/_app/reservations';
import { createFileRoute } from '@tanstack/react-router';

import { ReservationsPage } from '@/pages/_app/reservations';

export const Route = createFileRoute('/_app/reservations')({
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.prefetchQuery(dentistsListQueryOptions()),
      context.queryClient.prefetchQuery(
        appointmentsByDateQueryOptions(new Date())
      )
    ]);
  },
  component: ReservationsPage,
  validateSearch: reservationsSearchSchema
});
