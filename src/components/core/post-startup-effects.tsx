import { useSSE } from '@/hooks/core/sse';
import { useOrganizationCacheBoundary } from '@/hooks/core/organization-cache-boundary';

export function PostStartupEffects() {
  useSSE();
  useOrganizationCacheBoundary();

  return null;
}
