import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';
import { z } from 'zod';
import { loader } from '@/utils/pages/_app/treasury';

const treasurySearchSchema = z.object({
  tab: z.enum(['top-doctors', 'transactions']).optional()
});

export const Route = createFileRoute('/_app/treasury')({
  validateSearch: treasurySearchSchema,
  loader,
  component: lazyRouteComponent(
    () => import('@/pages/_app/treasury'),
    'TreasuryPage'
  )
});
