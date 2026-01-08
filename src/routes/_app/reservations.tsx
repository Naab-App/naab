import { createFileRoute } from '@tanstack/react-router';

import { ReservationsPage } from '@/pages/_app/reservations';
import { reservationsSearchSchema } from '@/schemas/routes/_app/reservations';

export const Route = createFileRoute('/_app/reservations')({
  component: ReservationsPage,
  validateSearch: reservationsSearchSchema
});
