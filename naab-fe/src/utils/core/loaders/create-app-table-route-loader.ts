import { queryClient } from '@/lib/convex/client';
import { loadAppRouteData } from '@/utils/core/loaders/app-route-data';

export function createAppTableRouteLoader(pathname: string) {
  return () => loadAppRouteData(pathname, queryClient);
}
