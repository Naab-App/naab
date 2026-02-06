import { api } from '@/api';
import { queryClient } from '@/integrations/tanstack-query/root-provider';
import { settingsSearchSchema } from '@/schemas/routes/_app/settings';
import { createFileRoute } from '@tanstack/react-router';

import { SettingsPage } from '@/pages/_app/settings';

export const Route = createFileRoute('/_app/settings')({
  component: SettingsPage,
  validateSearch: settingsSearchSchema,
  beforeLoad: async ({ search }) => {
    const session = queryClient.getQueryData(api.auth.keys.getSession) as
      | Awaited<ReturnType<typeof api.auth.functions.getSession>>
      | undefined;
    const sessionData = session?.data?.session as
      | { activeOrganizationId?: string | null }
      | undefined;
    const organizationId = sessionData?.activeOrganizationId;

    if (!organizationId) return;

    if (search.tab === 'clinic' || !search.tab) {
      const userId = session?.data?.user?.id;
      await Promise.all([
        userId
          ? queryClient.ensureQueryData(
              api.permissions.queryOptions.my({
                organizationId,
                userId
              })
            )
          : Promise.resolve(),
        queryClient.prefetchQuery(api.clinics.queryOptions.eligibleOwners())
      ]);
    }

    if (search.tab === 'billing') {
      await queryClient.ensureQueryData(
        api.subscriptions.queryOptions.list(organizationId)
      );
    }
  }
});
