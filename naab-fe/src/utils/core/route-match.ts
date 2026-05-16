import type { AnyRouter } from '@tanstack/react-router';

export function isDataWarmupShellRouteMatch(routeId: string): boolean {
  return (
    routeId === '/_app' ||
    routeId.startsWith('/_app/') ||
    routeId === '/_admin' ||
    routeId.startsWith('/_admin/')
  );
}

export function isDataWarmupShellRouterActive(router: AnyRouter): boolean {
  return router.state.matches.some((match) =>
    isDataWarmupShellRouteMatch(match.routeId)
  );
}

export function isRouteCodeWarmupShellRouteMatch(routeId: string): boolean {
  return (
    routeId === '/_app' ||
    routeId.startsWith('/_app/') ||
    routeId === '/_auth' ||
    routeId.startsWith('/_auth/') ||
    routeId === '/_admin' ||
    routeId.startsWith('/_admin/')
  );
}

export function isRouteCodeWarmupShellRouterActive(router: AnyRouter): boolean {
  return router.state.matches.some((match) =>
    isRouteCodeWarmupShellRouteMatch(match.routeId)
  );
}

export function isAppRouteMatch(routeId: string): boolean {
  return routeId === '/_app' || routeId.startsWith('/_app/');
}

export function isAuthRouteMatch(routeId: string): boolean {
  return routeId === '/_auth' || routeId.startsWith('/_auth/');
}
