import { createFileRoute } from '@tanstack/react-router';

import { dentistsListQueryOptions } from '@/api/dentists';
import { DentistsPage } from '@/pages/_app/dentists';
import { dentistsSearchSchema } from '@/schemas/routes/_app/dentists';

export const Route = createFileRoute('/_app/dentists')({
  beforeLoad: async (options) => {
    const { context } = options;
    await context.queryClient.ensureQueryData(dentistsListQueryOptions());
  },
  loader: async ({ context }) => {
    const dentistsData = await context.queryClient.ensureQueryData(
      dentistsListQueryOptions()
    );
    return { dentistsData };
  },
  component: DentistsPage,
  validateSearch: dentistsSearchSchema
});
