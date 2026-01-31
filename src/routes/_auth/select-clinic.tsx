import {
  clinicsWithOwnerQueryOptions,
  userInvitationsQueryOptions
} from '@/api/clinics';
import { createFileRoute, redirect } from '@tanstack/react-router';

import { SelectClinicPage } from '@/pages/_auth';

export const Route = createFileRoute('/_auth/select-clinic')({
  beforeLoad: async ({ context }) => {
    const [clinicsWithOwner] = await Promise.all([
      context.queryClient.ensureQueryData(clinicsWithOwnerQueryOptions()),
      context.queryClient.ensureQueryData(userInvitationsQueryOptions())
    ]);

    if (clinicsWithOwner.length === 0) {
      throw redirect({ to: '/create-clinic', replace: true });
    }
  },
  component: SelectClinicPage,
  staticData: {
    isAuthRoute: false,
    noProtection: false
  }
});
