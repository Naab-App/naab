export function isAppRouteMatch(routeId: string): boolean {
  return routeId === '/_app' || routeId.startsWith('/_app/');
}

export function isAuthRouteMatch(routeId: string): boolean {
  return routeId === '/_auth' || routeId.startsWith('/_auth/');
}
