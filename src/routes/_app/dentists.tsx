import { createFileRoute } from '@tanstack/react-router';

import { DentistsPage } from '@/pages/_app/dentists';

export const Route = createFileRoute('/_app/dentists')({
  component: DentistsPage
});

