import { createFileRoute } from '@tanstack/react-router';

import { api } from '@/api';
import { queryClient } from '@/integrations/tanstack-query/root-provider';
import { ReportsPage } from '@/pages/_app/reports';
import { reportsSearchSchema } from '@/schemas/routes/_app/reports';
import { withRouteErrorHandling } from '@/utils/common';

export const Route = createFileRoute('/_app/reports')({
  loader: withRouteErrorHandling(async () => {
    await queryClient.ensureQueryData(
      api.exports.queryOptions.list({
        page: 1,
        limit: 10,
      })
    );
  }),
  component: ReportsPage,
  validateSearch: reportsSearchSchema,
});
