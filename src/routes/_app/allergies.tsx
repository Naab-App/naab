import { createFileRoute } from '@tanstack/react-router';

import { api } from '@/api';
import { AllergiesPage } from '@/pages/_app/allergies';
import { queryClient } from '@/integrations/tanstack-query/root-provider';
import { allergiesSearchSchema } from '@/schemas/routes/_app/allergies';
import { withRouteErrorHandling } from '@/utils/common';

export const Route = createFileRoute('/_app/allergies')({
  loader: withRouteErrorHandling(async () => {
    await queryClient.ensureQueryData(api.allergies.queryOptions.list());
  }),
  component: AllergiesPage,
  validateSearch: allergiesSearchSchema,
});
