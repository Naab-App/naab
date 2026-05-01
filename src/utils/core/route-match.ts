export function isAppRouteMatch(routeId: string): boolean {
  return routeId === '/_app' || routeId.startsWith('/_app/');
}
