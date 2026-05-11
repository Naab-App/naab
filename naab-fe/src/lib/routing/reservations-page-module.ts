import { handleRecoverableAssetLoadError } from '@/utils/core/asset-reload-recovery';

type ReservationsPageModule = typeof import('@/pages/_app/reservations');

let reservationsPageModulePromise: Promise<ReservationsPageModule> | null =
  null;

export function loadReservationsPageModule(): Promise<ReservationsPageModule> {
  reservationsPageModulePromise ??= import('@/pages/_app/reservations').catch(
    (error) => {
      reservationsPageModulePromise = null;

      throw error;
    }
  );

  return reservationsPageModulePromise;
}

export function warmReservationsPageModule(): Promise<void> {
  return loadReservationsPageModule()
    .then(() => undefined)
    .catch(handleRecoverableAssetLoadError);
}
