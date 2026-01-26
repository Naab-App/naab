import {
  clinicsWithOwnerQueryOptions,
  userInvitationsQueryOptions
} from '@/api/clinics';
import { createFileRoute } from '@tanstack/react-router';

import { SelectClinicPage } from '@/pages/_auth';

export const Route = createFileRoute('/_auth/select-clinic')({
  beforeLoad: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(clinicsWithOwnerQueryOptions()),
      context.queryClient.ensureQueryData(userInvitationsQueryOptions())
    ]);
  },
  component: SelectClinicPage,
  staticData: {
    isAuthRoute: false,
    noProtection: false
  }
});
