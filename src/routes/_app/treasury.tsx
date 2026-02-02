import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';

import { api } from '@/api';
import { queryClient } from '@/integrations/tanstack-query/root-provider';
import { TreasuryPage } from '@/pages/_app/treasury';
import { withRouteErrorHandling } from '@/utils/common';

const treasurySearchSchema = z.object({
  tab: z.enum(['top-doctors', 'transactions']).optional()
});

export const Route = createFileRoute('/_app/treasury')({
  validateSearch: treasurySearchSchema,
  loader: withRouteErrorHandling(async () => {
    await queryClient.ensureQueryData(api.treasury.queryOptions.summary());
  }),
  component: TreasuryPage
});
