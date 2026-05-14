import { reservationsSearchSchema } from '@/schemas/routes/_app/reservations';
import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/reservations')({
  component: ReservationsRouteMarker,
  validateSearch: reservationsSearchSchema
});

function ReservationsRouteMarker() {
  return null;
}
