import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';

import { treasurySummaryQueryOptions } from '@/api/treasury';
import { TreasuryPage } from '@/pages/_app/treasury';
import { withRouteErrorHandling } from '@/utils/common';

const treasurySearchSchema = z.object({
  tab: z.enum(['top-doctors', 'transactions']).optional()
});

export const Route = createFileRoute('/_app/treasury')({
  validateSearch: treasurySearchSchema,
  loader: withRouteErrorHandling(async ({ context }) => {
    await context.queryClient.ensureQueryData(treasurySummaryQueryOptions());
  }),
  component: TreasuryPage
});
