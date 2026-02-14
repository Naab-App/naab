import { api } from '@/api';
import { getCachedAppData, prefetchQueries } from '@/utils/core/route-guards';

export interface SettingsLoaderDeps {
  tab?: string;
}

export async function loader(ctx: { deps: SettingsLoaderDeps }): Promise<void> {
  const { organizationId } = getCachedAppData();

  if (!organizationId) {
    return;
  }

  const entries: Parameters<typeof prefetchQueries>[1] = [
    [null, api.clinics.queryOptions.eligibleOwners()],
    [null, api.auth.queryOptions.listAccounts()]
  ];

  if (ctx.deps.tab === 'billing') {
    entries.push([null, api.subscriptions.queryOptions.list(organizationId)]);
  }

  await prefetchQueries(null, entries);
}
