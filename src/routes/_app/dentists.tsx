import { dentistsSearchSchema } from '@/schemas/routes/_app/dentists';
import { createFileRoute } from '@tanstack/react-router';
import { DentistsPage } from '@/pages/_app/dentists';
import { loader } from '@/utils/pages/_app/dentists';

export const Route = createFileRoute('/_app/dentists')({
  loader,
  component: DentistsPage,
  validateSearch: dentistsSearchSchema
});
