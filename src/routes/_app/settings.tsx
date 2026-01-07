import { createFileRoute } from '@tanstack/react-router';

import { activeClinicMemberRoleQueryOptions } from '@/api/clinics';
import { SettingsPage } from '@/pages/_app/settings';
import { settingsSearchSchema } from '@/schemas/routes/_app/settings';

export const Route = createFileRoute('/_app/settings')({
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(activeClinicMemberRoleQueryOptions());
  },
  component: SettingsPage,
  validateSearch: settingsSearchSchema
});
