import { handleRecoverableAssetLoadError } from '@/utils/core/asset-reload-recovery';

type ReservationsPageModule = typeof import('@/pages/_app/reservations');

let reservationsPageModulePromise: Promise<ReservationsPageModule> | null =
  null;
let reservationsPageWarmMountPromise: Promise<void> | null = null;
let reservationsPageWarmMountReady = false;

const reservationsPageWarmMountSubscribers = new Set<() => void>();

function notifyReservationsPageWarmMountSubscribers() {
  reservationsPageWarmMountSubscribers.forEach((listener) => {
    listener();
  });
}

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

export function requestReservationsPageWarmMount(): Promise<void> {
  if (reservationsPageWarmMountReady) {
    notifyReservationsPageWarmMountSubscribers();

    return Promise.resolve();
  }

  reservationsPageWarmMountPromise ??= loadReservationsPageModule()
    .then(() => {
      reservationsPageWarmMountReady = true;
      notifyReservationsPageWarmMountSubscribers();
    })
    .catch((error) => {
      reservationsPageWarmMountPromise = null;
      handleRecoverableAssetLoadError(error);
    });

  return reservationsPageWarmMountPromise;
}

export function hasReservationsPageWarmMountReady(): boolean {
  return reservationsPageWarmMountReady;
}

export function subscribeReservationsPageWarmMountRequests(
  listener: () => void
): () => void {
  reservationsPageWarmMountSubscribers.add(listener);

  if (reservationsPageWarmMountReady) {
    queueMicrotask(listener);
  }

  return () => {
    reservationsPageWarmMountSubscribers.delete(listener);
  };
}
