import { allergiesSearchSchema } from '@/schemas/routes/_app/allergies';
import { createFileRoute } from '@tanstack/react-router';
import { AllergiesPage } from '@/pages/_app/allergies';

// import { createAppTableRouteLoader } from '@/utils/core/loaders/create-app-table-route-loader';

export const Route = createFileRoute('/_app/allergies')({
  // loader: createAppTableRouteLoader('/allergies'),
  component: AllergiesPage,
  validateSearch: allergiesSearchSchema
});
