import { patientsListQueryOptions } from '@/api/patients';
import { patientsSearchSchema } from '@/schemas/routes/_app/patients';
import { createFileRoute } from '@tanstack/react-router';

import { PatientsPage } from '@/pages/_app/patients';
import { withRouteErrorHandling } from '@/utils/common';

export const Route = createFileRoute('/_app/patients')({
  loader: withRouteErrorHandling(async ({ context }) => {
    await context.queryClient.ensureQueryData(patientsListQueryOptions());
  }),
  component: PatientsPage,
  validateSearch: patientsSearchSchema
});
