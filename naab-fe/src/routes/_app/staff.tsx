import { staffSearchSchema } from '@/schemas/routes/_app/staff';
import { createFileRoute } from '@tanstack/react-router';
import { StaffPage } from '@/pages/_app/staff';

// import { createAppTableRouteLoader } from '@/utils/core/loaders/create-app-table-route-loader';

export const Route = createFileRoute('/_app/staff')({
  // loader: createAppTableRouteLoader('/staff'),
  component: StaffPage,
  validateSearch: staffSearchSchema
});
