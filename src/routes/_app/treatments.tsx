import { createFileRoute } from '@tanstack/react-router';

import { api } from '@/api';
import { queryClient } from '@/integrations/tanstack-query/root-provider';
import { TreatmentsPage } from '@/pages/_app/treatments';
import { treatmentsSearchSchema } from '@/schemas/routes/_app/treatments';
import { withRouteErrorHandling } from '@/utils/common';

export const Route = createFileRoute('/_app/treatments')({
  loader: withRouteErrorHandling(async () => {
    await queryClient.ensureQueryData(
      api.treatments.queryOptions.list({ page: 1, limit: 10 })
    );
  }),
  component: TreatmentsPage,
  validateSearch: treatmentsSearchSchema
});
