import { branchesListQueryOptions } from '@/api/branches';
import { branchesSearchSchema } from '@/schemas/routes/_app/branches';
import { createFileRoute } from '@tanstack/react-router';

import { BranchesPage } from '@/pages/_app/branches';
import { withRouteErrorHandling } from '@/utils/common';

export const Route = createFileRoute('/_app/branches')({
  loader: withRouteErrorHandling(async ({ context }) => {
    await context.queryClient.ensureQueryData(branchesListQueryOptions());
  }),
  component: BranchesPage,
  validateSearch: branchesSearchSchema
});
