import { familiesSearchSchema } from '@/schemas/routes/_app/families';
import { createFileRoute } from '@tanstack/react-router';
import { FamiliesPage } from '@/pages/_app/families';

// import { createAppTableRouteLoader } from '@/utils/core/loaders/create-app-table-route-loader';

export const Route = createFileRoute('/_app/families')({
  // loader: createAppTableRouteLoader('/families'),
  component: FamiliesPage,
  validateSearch: familiesSearchSchema
});
