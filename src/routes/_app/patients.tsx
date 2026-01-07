import { createFileRoute } from '@tanstack/react-router';

import { patientsListQueryOptions } from '@/api/patients';
import { PatientsPage } from '@/pages/_app/patients';
import { patientsSearchSchema } from '@/schemas/routes/_app/patients';

export const Route = createFileRoute('/_app/patients')({
  beforeLoad: async (options) => {
    const { context } = options;
    await context.queryClient.ensureQueryData(patientsListQueryOptions());
  },
  loader: async ({ context }) => {
    const patientsData = await context.queryClient.ensureQueryData(
      patientsListQueryOptions()
    );
    return { patientsData };
  },
  component: PatientsPage,
  validateSearch: patientsSearchSchema
});
