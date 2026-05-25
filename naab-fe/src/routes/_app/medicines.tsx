import { medicinesSearchSchema } from '@/schemas/routes/_app/medicines';
import { createFileRoute } from '@tanstack/react-router';
import { MedicinesPage } from '@/pages/_app/medicines';

// import { createAppTableRouteLoader } from '@/utils/core/loaders/create-app-table-route-loader';

export const Route = createFileRoute('/_app/medicines')({
  // loader: createAppTableRouteLoader('/medicines'),
  component: MedicinesPage,
  validateSearch: medicinesSearchSchema
});
