import { treasurySearchSchema } from '@/schemas/routes/_app/treasury';
import { createFileRoute } from '@tanstack/react-router';
import { TreasuryPage } from '@/pages/_app/treasury';

export const Route = createFileRoute('/_app/treasury')({
  validateSearch: treasurySearchSchema,
  component: TreasuryPage
});
