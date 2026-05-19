import { familiesSearchSchema } from '@/schemas/routes/_app/families';
import { createFileRoute } from '@tanstack/react-router';
import { FamiliesPage } from '@/pages/_app/families';

export const Route = createFileRoute('/_app/families')({
  component: FamiliesPage,
  validateSearch: familiesSearchSchema
});
