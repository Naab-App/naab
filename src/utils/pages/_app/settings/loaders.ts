import { api } from '@/api';
import { getCachedAppData, prefetchQueries } from '@/utils/core/route-guards';

const SETTINGS_APPEARANCE_FLAG_ICON_URLS = [
  'https://purecatamphetamine.github.io/country-flag-icons/3x2/SA.svg',
  'https://purecatamphetamine.github.io/country-flag-icons/3x2/GB.svg'
] as const;

function preloadSettingsAppearanceFlagIcons() {
  if (typeof Image === 'undefined') {
    return;
  }
  for (const url of SETTINGS_APPEARANCE_FLAG_ICON_URLS) {
    const img = new Image();
    img.src = url;
  }
}

export interface SettingsLoaderDeps {
  tab?: string;
}

export async function loader(ctx: { deps: SettingsLoaderDeps }): Promise<void> {
  preloadSettingsAppearanceFlagIcons();

  const { organizationId } = getCachedAppData();

  if (!organizationId) {
    return;
  }

  const entries: Parameters<typeof prefetchQueries>[1] = [
    [null, api.clinics.queryOptions.eligibleOwners()],
    [null, api.auth.queryOptions.listAccounts()]
  ];

  if (ctx.deps.tab === 'billing') {
    entries.push(
      [null, api.subscriptions.queryOptions.info(organizationId)],
      [null, api.subscriptions.queryOptions.plans()]
    );
  }

  await prefetchQueries(null, entries);
}
