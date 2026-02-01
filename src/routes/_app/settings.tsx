import { authKeys, getSessionFn } from '@/api/auth';
import { subscriptionsListQueryOptions } from '@/api/subscriptions';
import { settingsSearchSchema } from '@/schemas/routes/_app/settings';
import { createFileRoute } from '@tanstack/react-router';

import { SettingsPage } from '@/pages/_app/settings';

export const Route = createFileRoute('/_app/settings')({
  component: SettingsPage,
  validateSearch: settingsSearchSchema,
  beforeLoad: async ({ context, search }) => {
    if (search.tab !== 'billing') return;

    const session = context.queryClient.getQueryData(authKeys.getSession) as
      | Awaited<ReturnType<typeof getSessionFn>>
      | undefined;
    const sessionData = session?.data?.session as
      | { activeOrganizationId?: string | null }
      | undefined;
    const organizationId = sessionData?.activeOrganizationId;

    if (!organizationId) return;

    await context.queryClient.ensureQueryData(
      subscriptionsListQueryOptions(organizationId)
    );
  }
});
