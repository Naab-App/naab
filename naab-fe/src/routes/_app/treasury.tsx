import { treasurySearchSchema } from '@/schemas/routes/_app/treasury';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/treasury')({
  validateSearch: treasurySearchSchema,
  component: lazyRouteComponent(
    () => import('@/pages/_app/treasury'),
    'TreasuryPage'
  )
});
