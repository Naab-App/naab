import { createFileRoute } from '@tanstack/react-router';

import { dentistsListQueryOptions } from '@/api/dentists';
import { DentistsPage } from '@/pages/_app/dentists';

export const Route = createFileRoute('/_app/dentists')({
  loader: async ({ context }) => {
    const dentistsData = await context.queryClient.ensureQueryData(
      dentistsListQueryOptions()
    );
    return { dentistsData };
  },
  component: DentistsPage
});
