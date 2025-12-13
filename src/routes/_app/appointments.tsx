import { createFileRoute } from '@tanstack/react-router';

import { AppointmentsPage } from '@/pages/_app/appointments';

export const Route = createFileRoute('/_app/appointments')({
  component: AppointmentsPage
});

