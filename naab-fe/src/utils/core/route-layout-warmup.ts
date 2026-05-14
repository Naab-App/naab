import { normalizePathname } from '@/utils/core/pathname';

export type LayoutWarmRoutePath = '/reservations';

type LayoutWarmRouteListener = (path: LayoutWarmRoutePath) => void;
type ReservationsPageModule = typeof import('@/pages/_app/reservations');

const RESERVATIONS_ROUTE_PATH = '/reservations';
const layoutWarmRouteListeners = new Set<LayoutWarmRouteListener>();

let reservationsPageImport: Promise<ReservationsPageModule> | null = null;

export function getLayoutWarmRoutePath(
  pathname: string | null | undefined
): LayoutWarmRoutePath | null {
  return normalizePathname(pathname ?? '') === RESERVATIONS_ROUTE_PATH
    ? RESERVATIONS_ROUTE_PATH
    : null;
}

export function loadReservationsWarmRoute(): Promise<ReservationsPageModule> {
  reservationsPageImport ??= import('@/pages/_app/reservations').catch(
    (error) => {
      reservationsPageImport = null;
      throw error;
    }
  );

  return reservationsPageImport;
}

export function requestRouteLayoutWarmup(
  pathname: string | null | undefined
): boolean {
  const warmPath = getLayoutWarmRoutePath(pathname);
  if (!warmPath) {
    return false;
  }

  void loadReservationsWarmRoute().catch(() => undefined);

  for (const listener of layoutWarmRouteListeners) {
    listener(warmPath);
  }

  return true;
}

export function subscribeRouteLayoutWarmupRequests(
  listener: LayoutWarmRouteListener
): () => void {
  layoutWarmRouteListeners.add(listener);

  return () => {
    layoutWarmRouteListeners.delete(listener);
  };
}
