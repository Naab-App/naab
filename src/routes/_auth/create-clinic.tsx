import { createFileRoute } from '@tanstack/react-router';

import { CreateClinicPage } from '@/pages/_auth';

export const Route = createFileRoute('/_auth/create-clinic')({
  component: CreateClinicPage,
  staticData: {
    isAuthRoute: false,
    noProtection: false
  }
});
