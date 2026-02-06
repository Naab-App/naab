import { api } from '@/api';
import { queryClient } from '@/integrations/tanstack-query/root-provider';
import { dentistsSearchSchema } from '@/schemas/routes/_app/dentists';
import { createFileRoute } from '@tanstack/react-router';

import { DentistsPage } from '@/pages/_app/dentists';
import { withRouteErrorHandling } from '@/utils/common';

export const Route = createFileRoute('/_app/dentists')({
  loader: withRouteErrorHandling(async () => {
    await queryClient.ensureQueryData(
      api.dentists.queryOptions.list({ page: 1, limit: 10 })
    );
  }),
  component: DentistsPage,
  validateSearch: dentistsSearchSchema
});
