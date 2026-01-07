import { createFileRoute } from '@tanstack/react-router';

import { branchesListQueryOptions } from '@/api/branches';
import { BranchesPage } from '@/pages/_app/branches';
import { branchesSearchSchema } from '@/schemas/routes/_app/branches';

export const Route = createFileRoute('/_app/branches')({
  beforeLoad: async (options) => {
    const { context } = options;
    await context.queryClient.ensureQueryData(branchesListQueryOptions());
  },
  loader: async ({ context }) => {
    const branchesData = await context.queryClient.ensureQueryData(
      branchesListQueryOptions()
    );
    return { branchesData };
  },
  component: BranchesPage,
  validateSearch: branchesSearchSchema
});
