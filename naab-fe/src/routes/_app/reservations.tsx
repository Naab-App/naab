import { reservationsSearchSchema } from '@/schemas/routes/_app/reservations';
import { createFileRoute } from '@tanstack/react-router';
import { ReservationsPage } from '@/pages/_app/reservations';

export const Route = createFileRoute('/_app/reservations')({
  component: ReservationsRoute,
  validateSearch: reservationsSearchSchema
});

function ReservationsRoute() {
  return (
    <div
      className="absolute inset-0 flex min-h-0 min-w-0 flex-col bg-background-base"
      data-route-layout="reservations"
    >
      <ReservationsPage />
    </div>
  );
}
