import { useRouteWarmupCoordinator } from '@/hooks/core/route-warmup-coordinator';
import type { AnyRouter } from '@tanstack/react-router';

interface RouteWarmupCoordinatorProps {
  router: AnyRouter;
}

export function RouteWarmupCoordinator(props: RouteWarmupCoordinatorProps) {
  useRouteWarmupCoordinator(props);

  return null;
}
