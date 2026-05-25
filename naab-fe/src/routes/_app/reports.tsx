import { reportsSearchSchema } from '@/schemas/routes/_app/reports';
import { createFileRoute } from '@tanstack/react-router';
import { ReportsPage } from '@/pages/_app/reports';

// import { createAppTableRouteLoader } from '@/utils/core/loaders/create-app-table-route-loader';

export const Route = createFileRoute('/_app/reports')({
  // loader: createAppTableRouteLoader('/reports'),
  component: ReportsPage,
  validateSearch: reportsSearchSchema
});
