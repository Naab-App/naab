import { useSSE } from '@/hooks/core/sse';
import { useOrganizationCacheBoundary } from '@/hooks/core/use-organization-cache-boundary';

export function PostStartupEffects() {
  useSSE();
  useOrganizationCacheBoundary();

  return null;
}
