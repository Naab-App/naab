import { api } from '@/api';
import {
  getCachedAppData,
  prefetchQueries,
  shouldShowInitialSkeletonForQueries
} from '@/utils/core/route-guards';

export interface SettingsLoaderDeps {
  tab?: string;
}

export async function loader(ctx: { deps: SettingsLoaderDeps }) {
  const { organizationId } = getCachedAppData();

  if (!organizationId) {
    return { showInitialSkeleton: false };
  }

  const entries: Parameters<typeof prefetchQueries>[1] = [
    [null, api.clinics.queryOptions.eligibleOwners()],
    [null, api.auth.queryOptions.listAccounts()]
  ];
  const showInitialSkeleton =
    ctx.deps.tab === 'billing'
      ? shouldShowInitialSkeletonForQueries(
          api.subscriptions.queryOptions.list(organizationId)
        )
      : false;

  if (ctx.deps.tab === 'billing') {
    entries.push([null, api.subscriptions.queryOptions.list(organizationId)]);
  }

  await prefetchQueries(null, entries);

  return { showInitialSkeleton };
}
