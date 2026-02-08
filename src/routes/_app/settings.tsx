import { api } from '@/api';
import { queryClient } from '@/integrations/tanstack-query/root-provider';
import { settingsSearchSchema } from '@/schemas/routes/_app/settings';
import { withRouteErrorHandling } from '@/utils/common/route-error-handler';
import { createFileRoute } from '@tanstack/react-router';

import { SettingsPage } from '@/pages/_app/settings';

export const Route = createFileRoute('/_app/settings')({
  component: SettingsPage,
  validateSearch: settingsSearchSchema,
  loaderDeps: ({ search }) => ({ tab: search.tab }),
  loader: withRouteErrorHandling<{ deps: { tab?: string } }>(
    async ({ deps }) => {
      const session = queryClient.getQueryData(api.auth.keys.getSession) as
        | Awaited<ReturnType<typeof api.auth.functions.getSession>>
        | undefined;
      const sessionData = session?.data?.session as
        | { activeOrganizationId?: string | null }
        | undefined;
      const organizationId = sessionData?.activeOrganizationId;

      if (!organizationId) return;

      const userId = session?.data?.user?.id;

      const prefetches: Promise<unknown>[] = [
        queryClient.ensureQueryData(api.clinics.queryOptions.eligibleOwners()),
        queryClient.ensureQueryData(api.auth.queryOptions.listAccounts())
      ];

      if (deps.tab === 'clinic' || !deps.tab) {
        if (userId) {
          prefetches.push(
            queryClient.ensureQueryData(
              api.permissions.queryOptions.my({ organizationId, userId })
            )
          );
        }
      }

      if (deps.tab === 'billing') {
        prefetches.push(
          queryClient.ensureQueryData(
            api.subscriptions.queryOptions.list(organizationId)
          )
        );
      }

      await Promise.all(prefetches);
    }
  )
});
