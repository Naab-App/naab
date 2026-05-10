import type { AnyRouter } from '@tanstack/react-router';
import { useRouteWarmupCoordinator } from '@/hooks/core/route-warmup-coordinator';

interface RouteWarmupCoordinatorProps {
  router: AnyRouter;
}

export function RouteWarmupCoordinator(props: RouteWarmupCoordinatorProps) {
  useRouteWarmupCoordinator(props);

  return null;
}
