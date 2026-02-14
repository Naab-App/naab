import { createFileRoute } from '@tanstack/react-router';
import { TreasuryPage } from '@/pages/_app/treasury';
import { z } from 'zod';
import { loader } from '@/utils/pages/_app/treasury';

const treasurySearchSchema = z.object({
  tab: z.enum(['top-doctors', 'transactions']).optional()
});

export const Route = createFileRoute('/_app/treasury')({
  validateSearch: treasurySearchSchema,
  loader,
  component: TreasuryPage
});
