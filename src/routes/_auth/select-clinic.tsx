import { createFileRoute } from '@tanstack/react-router';

import {
  clinicsWithOwnerQueryOptions,
  userInvitationsQueryOptions
} from '@/api/clinics';
import { SelectClinicPage } from '@/pages/_auth';

export const Route = createFileRoute('/_auth/select-clinic')({
  loader: async ({ context }) => {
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
