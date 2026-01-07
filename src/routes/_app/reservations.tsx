import { createFileRoute } from '@tanstack/react-router';

import { appointmentsByDateQueryOptions } from '@/api/appointments';
import { dentistsListQueryOptions } from '@/api/dentists';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { ReservationsPage } from '@/pages/_app/reservations';
import { reservationsSearchSchema } from '@/schemas/routes/_app/reservations';

export const Route = createFileRoute('/_app/reservations')({
  loader: async ({ context }) => {
    // Prefetch both dentists and today's appointments in parallel for instant loading
    await Promise.all([
      context.queryClient.ensureQueryData(dentistsListQueryOptions()),
      context.queryClient.prefetchQuery(appointmentsByDateQueryOptions(new Date()))
    ]);
  },
  pendingComponent: () => (
    <div className="flex items-center justify-center h-full">
      <LoadingSpinner size="lg" />
    </div>
  ),
  component: ReservationsPage,
  validateSearch: reservationsSearchSchema
});
