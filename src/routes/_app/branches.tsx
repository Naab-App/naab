import { api } from '@/api';
import { queryClient } from '@/integrations/tanstack-query/root-provider';
import { branchesSearchSchema } from '@/schemas/routes/_app/branches';
import { createFileRoute } from '@tanstack/react-router';

import { BranchesPage } from '@/pages/_app/branches';
import { withRouteErrorHandling } from '@/utils/common';

export const Route = createFileRoute('/_app/branches')({
  loader: withRouteErrorHandling(async () => {
    await queryClient.ensureQueryData(api.branches.queryOptions.list());
  }),
  component: BranchesPage,
  validateSearch: branchesSearchSchema
});
