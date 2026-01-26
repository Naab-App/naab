import { treasurySummaryQueryOptions } from '@/api/treasury/query-options';
import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';

import { ClinicPage } from '@/pages/_app/clinic';

const clinicSearchSchema = z.object({
  tab: z.enum(['top-doctors', 'transactions']).optional()
});

export const Route = createFileRoute('/_app/clinic')({
  validateSearch: clinicSearchSchema,
  loader: async ({ context }) => {
    await context.queryClient.prefetchQuery(treasurySummaryQueryOptions());
  },
  component: ClinicPage
});
