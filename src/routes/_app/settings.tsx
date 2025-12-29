import { createFileRoute } from '@tanstack/react-router';

import { activeClinicMemberRoleQueryOptions } from '@/api/clinics';
import { accountInfoQueryOptions } from '@/api/users';
import { SettingsPage } from '@/pages/_app/settings';

export const Route = createFileRoute('/_app/settings')({
  loader: async ({ context }) => {
    await Promise.allSettled([
      context.queryClient.ensureQueryData(accountInfoQueryOptions()),
      context.queryClient.ensureQueryData(activeClinicMemberRoleQueryOptions())
    ]);
  },
  component: SettingsPage
});
