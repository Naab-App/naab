import type { AnyRouter } from '@tanstack/react-router';

function isRouteGroupMatch(
  routeId: string,
  group: 'admin' | 'auth' | 'app'
): boolean {
  const prefix = `/_${group}`;

  return routeId === prefix || routeId.startsWith(`${prefix}/`);
}

export function isAdminRouteMatch(routeId: string): boolean {
  return isRouteGroupMatch(routeId, 'admin');
}

export function isAuthRouteMatch(routeId: string): boolean {
  return isRouteGroupMatch(routeId, 'auth');
}

export function isAppRouteMatch(routeId: string): boolean {
  return isRouteGroupMatch(routeId, 'app');
}

export function isRouteCodeWarmupShellRouterActive(router: AnyRouter): boolean {
  return router.state.matches.some(
    (match) =>
      isAppRouteMatch(match.routeId) ||
      isAuthRouteMatch(match.routeId) ||
      isAdminRouteMatch(match.routeId)
  );
}
