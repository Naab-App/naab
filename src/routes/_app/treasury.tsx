import { treasurySearchSchema } from '@/schemas/routes/_app/treasury';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';
import { loader } from '@/utils/pages/_app/treasury';

export const Route = createFileRoute('/_app/treasury')({
  validateSearch: treasurySearchSchema,
  loader,
  component: lazyRouteComponent(
    () => import('@/pages/_app/treasury'),
    'TreasuryPage'
  )
});
