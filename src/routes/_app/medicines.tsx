import { medicinesSearchSchema } from '@/schemas/routes/_app/medicines';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/medicines')({
  component: lazyRouteComponent(
    () => import('@/pages/_app/medicines'),
    'MedicinesPage'
  ),
  validateSearch: medicinesSearchSchema
});
