import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';

import { expensesQueryOptions } from '@/api/expenses';
import { treasurySummaryQueryOptions } from '@/api/treasury';
import { ClinicPage } from '@/pages/_app/clinic';
import { withRouteErrorHandling } from '@/utils/common';

const clinicSearchSchema = z.object({
  tab: z.enum(['top-doctors', 'transactions', 'expenses']).optional()
});

export const Route = createFileRoute('/_app/clinic')({
  validateSearch: clinicSearchSchema,
  loader: withRouteErrorHandling(async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(treasurySummaryQueryOptions()),
      context.queryClient.ensureQueryData(expensesQueryOptions({ limit: 50 }))
    ]);
  }),
  component: ClinicPage
});
