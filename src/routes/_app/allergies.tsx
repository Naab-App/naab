import { allergiesSearchSchema } from '@/schemas/routes/_app/allergies';
import { createFileRoute } from '@tanstack/react-router';
import { AllergiesPage } from '@/pages/_app/allergies';
import { loader } from '@/utils/pages/_app/allergies';

export const Route = createFileRoute('/_app/allergies')({
  loader,
  component: AllergiesPage,
  validateSearch: allergiesSearchSchema
});
