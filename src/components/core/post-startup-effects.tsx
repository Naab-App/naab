import { useOrganizationCacheBoundary } from '@/hooks/core/organization-cache-boundary';
import { useSSE } from '@/hooks/core/sse';

export function PostStartupEffects() {
  useSSE();
  useOrganizationCacheBoundary();

  return null;
}
