import { createFileRoute } from '@tanstack/react-router';

import { ProfilePage } from '@/pages/_app/profile';

export const Route = createFileRoute('/_app/profile')({
  component: ProfilePage
});

