import { normalizePathname } from '@/utils/core/pathname';

export type LayoutWarmRoutePath = '/reservations';

type ReservationsPageModule = typeof import('@/pages/_app/reservations');

const RESERVATIONS_ROUTE_PATH = '/reservations';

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

  return true;
}
