import { api } from '@/api';
import { queryClient } from '@/integrations/tanstack-query/root-provider';
import { patientsSearchSchema } from '@/schemas/routes/_app/patients';
import { createFileRoute } from '@tanstack/react-router';

import { PatientsPage } from '@/pages/_app/patients';
import { withRouteErrorHandling } from '@/utils/common';

export const Route = createFileRoute('/_app/patients')({
  loader: withRouteErrorHandling(async () => {
    await queryClient.ensureQueryData(
      api.patients.queryOptions.list({ page: 1, limit: 10 })
    );
  }),
  component: PatientsPage,
  validateSearch: patientsSearchSchema
});
