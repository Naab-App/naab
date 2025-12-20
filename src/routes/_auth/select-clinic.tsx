import { createFileRoute } from '@tanstack/react-router';

import { SelectClinicPage } from '@/pages/_auth';

export const Route = createFileRoute('/_auth/select-clinic')({
  component: SelectClinicPage,
  staticData: {
    isAuthRoute: false,
    noProtection: false
  }
});
