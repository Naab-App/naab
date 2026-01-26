import { dentistsListQueryOptions } from '@/api/dentists';
import { dentistsSearchSchema } from '@/schemas/routes/_app/dentists';
import { createFileRoute } from '@tanstack/react-router';

import { DentistsPage } from '@/pages/_app/dentists';
import { withRouteErrorHandling } from '@/utils/common';

export const Route = createFileRoute('/_app/dentists')({
  loader: withRouteErrorHandling(async ({ context }) => {
    await context.queryClient.ensureQueryData(dentistsListQueryOptions());
  }),
  component: DentistsPage,
  validateSearch: dentistsSearchSchema
});
