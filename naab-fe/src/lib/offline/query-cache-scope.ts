import { readStoredConvexAuthTokens } from '@/lib/convex/client';
import { readPersistedActiveOrganization } from '@/utils/core/active-organization-storage';

function hashScopePart(value: string): string {
  let hash = 0x811c9dc5;

  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }

  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function getOfflineQueryCacheScope(): string | null {
  const tokens = readStoredConvexAuthTokens();
  if (!tokens?.refreshToken) {
    return null;
  }

  const activeOrganization = readPersistedActiveOrganization();
  const userId = activeOrganization?.userId ?? 'unknown-user';
  const activeOrganizationId =
    activeOrganization?.activeOrganizationId ?? 'no-active-organization';

  return [
    `auth:${hashScopePart(tokens.refreshToken)}`,
    `user:${userId}`,
    `org:${activeOrganizationId}`
  ].join('|');
}
