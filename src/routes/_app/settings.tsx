import { api } from '@/api';
import { queryClient } from '@/integrations/tanstack-query/root-provider';
import { settingsSearchSchema } from '@/schemas/routes/_app/settings';
import { createFileRoute } from '@tanstack/react-router';

import { SettingsPage } from '@/pages/_app/settings';

export const Route = createFileRoute('/_app/settings')({
  component: SettingsPage,
  validateSearch: settingsSearchSchema,
  beforeLoad: async ({ search }) => {
    if (search.tab !== 'billing') return;

    const session = queryClient.getQueryData(api.auth.keys.getSession) as
      | Awaited<ReturnType<typeof api.auth.functions.getSession>>
      | undefined;
    const sessionData = session?.data?.session as
      | { activeOrganizationId?: string | null }
      | undefined;
    const organizationId = sessionData?.activeOrganizationId;

    if (!organizationId) return;

    await queryClient.ensureQueryData(
      api.subscriptions.queryOptions.list(organizationId)
    );
  }
});
