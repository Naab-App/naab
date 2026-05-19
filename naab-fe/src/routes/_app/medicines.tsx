import { medicinesSearchSchema } from '@/schemas/routes/_app/medicines';
import { createFileRoute } from '@tanstack/react-router';
import { MedicinesPage } from '@/pages/_app/medicines';

export const Route = createFileRoute('/_app/medicines')({
  component: MedicinesPage,
  validateSearch: medicinesSearchSchema
});
