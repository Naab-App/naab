import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';

import { api } from '@/api';
import { queryClient } from '@/integrations/tanstack-query/root-provider';
import { ClinicPage } from '@/pages/_app/clinic';
import { withRouteErrorHandling } from '@/utils/common';

const clinicSearchSchema = z.object({
  tab: z.enum(['top-doctors', 'transactions', 'expenses']).optional()
});

export const Route = createFileRoute('/_app/clinic')({
  validateSearch: clinicSearchSchema,
  loader: withRouteErrorHandling(async () => {
    await Promise.all([
      queryClient.ensureQueryData(api.treasury.queryOptions.summary()),
      queryClient.ensureQueryData(api.expenses.queryOptions.list({ limit: 50 }))
    ]);
  }),
  component: ClinicPage
});
