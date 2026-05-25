import { treasurySearchSchema } from '@/schemas/routes/_app/treasury';
import { createFileRoute } from '@tanstack/react-router';
import { TreasuryPage } from '@/pages/_app/treasury';

// import { createAppTableRouteLoader } from '@/utils/core/loaders/create-app-table-route-loader';

export const Route = createFileRoute('/_app/treasury')({
  // loader: createAppTableRouteLoader('/treasury'),
  validateSearch: treasurySearchSchema,
  component: TreasuryPage
});
