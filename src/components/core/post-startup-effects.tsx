import { useOrganizationCacheBoundary } from '@/hooks/core/organization-cache-boundary';

export function PostStartupEffects() {
  useOrganizationCacheBoundary();

  return null;
}
