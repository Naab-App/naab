import { createFileRoute } from '@tanstack/react-router';

import { patientsListQueryOptions } from '@/api/patients';
import { PatientsPage } from '@/pages/_app/patients';

export const Route = createFileRoute('/_app/patients')({
  loader: async ({ context }) => {
    const patientsData = await context.queryClient.ensureQueryData(
      patientsListQueryOptions()
    );
    return { patientsData };
  },
  component: PatientsPage
});

