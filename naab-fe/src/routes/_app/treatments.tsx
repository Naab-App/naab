import { treatmentsSearchSchema } from '@/schemas/routes/_app/treatments';
import { createFileRoute } from '@tanstack/react-router';
import { TreatmentsPage } from '@/pages/_app/treatments';

// import { createAppTableRouteLoader } from '@/utils/core/loaders/create-app-table-route-loader';

export const Route = createFileRoute('/_app/treatments')({
  // loader: createAppTableRouteLoader('/treatments'),
  component: TreatmentsPage,
  validateSearch: treatmentsSearchSchema
});
