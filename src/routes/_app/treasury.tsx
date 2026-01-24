import { treasurySummaryQueryOptions } from '@/api/treasury/query-options';
import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';

import { TreasuryPage } from '@/pages/_app/treasury';

const treasurySearchSchema = z.object({
  tab: z.enum(['top-doctors', 'transactions']).optional()
});

export const Route = createFileRoute('/_app/treasury')({
  validateSearch: treasurySearchSchema,
  loader: async ({ context }) => {
    await context.queryClient.prefetchQuery(treasurySummaryQueryOptions());
  },
  component: TreasuryPage
});
