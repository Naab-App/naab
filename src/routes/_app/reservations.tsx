import { createFileRoute } from '@tanstack/react-router';

import { appointmentsByDateQueryOptions } from '@/api/appointments';
import { dentistsListQueryOptions } from '@/api/dentists';
import { ReservationsPage } from '@/pages/_app/reservations';
import { reservationsSearchSchema } from '@/schemas/routes/_app/reservations';
import { withRouteErrorHandling } from '@/utils/common';

export const Route = createFileRoute('/_app/reservations')({
  loader: withRouteErrorHandling(async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(dentistsListQueryOptions()),
      context.queryClient.ensureQueryData(appointmentsByDateQueryOptions(new Date()))
    ]);
  }),
  component: ReservationsPage,
  validateSearch: reservationsSearchSchema
});
