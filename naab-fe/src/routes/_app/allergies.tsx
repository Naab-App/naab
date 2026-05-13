import { allergiesSearchSchema } from '@/schemas/routes/_app/allergies';
import { createFileRoute } from '@tanstack/react-router';
import { AllergiesPage } from '@/pages/_app/allergies';

export const Route = createFileRoute('/_app/allergies')({
  component: AllergiesPage,
  validateSearch: allergiesSearchSchema
});
