import { registerSW } from 'virtual:pwa-register';

type ApplyServiceWorkerUpdate = (reloadPage?: boolean) => Promise<void>;

const SERVICE_WORKER_UPDATE_INTERVAL_MS = 60 * 60 * 1000;

let applyServiceWorkerUpdate: ApplyServiceWorkerUpdate | null = null;
let serviceWorkerRegistration: ServiceWorkerRegistration | null = null;
let serviceWorkerUrl: string | null = null;

async function checkForServiceWorkerUpdate(
  swUrl: string,
  registration: ServiceWorkerRegistration
): Promise<void> {
  if (registration.installing || !navigator) {
    return;
  }

  if ('connection' in navigator && !navigator.onLine) {
    return;
  }

  try {
    const response = await fetch(swUrl, {
      cache: 'no-store',
      headers: {
        cache: 'no-store',
        'cache-control': 'no-cache'
      }
    });

    if (response?.status === 200) {
      await registration.update();
    }
  } catch {
    void 0;
  }
}

function startPeriodicServiceWorkerUpdates(
  swUrl: string,
  registration: ServiceWorkerRegistration
): void {
  const runCheck = () => {
    void checkForServiceWorkerUpdate(swUrl, registration);
  };

  const handleVisibilityChange = () => {
    if (document.visibilityState === 'visible') {
      runCheck();
    }
  };

  const handleOnline = () => {
    runCheck();
  };

  runCheck();
  document.addEventListener('visibilitychange', handleVisibilityChange);
  window.addEventListener('online', handleOnline);
  window.setInterval(runCheck, SERVICE_WORKER_UPDATE_INTERVAL_MS);
}

export function getApplyServiceWorkerUpdate(): ApplyServiceWorkerUpdate | null {
  return applyServiceWorkerUpdate;
}

export async function probeServiceWorkerUpdate(): Promise<void> {
  if (!serviceWorkerRegistration || !serviceWorkerUrl) {
    return;
  }

  await checkForServiceWorkerUpdate(
    serviceWorkerUrl,
    serviceWorkerRegistration
  );
}

function registerAppServiceWorkerNow(): void {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return;
  }

  applyServiceWorkerUpdate = registerSW({
    immediate: true,
    onRegisteredSW(swUrl, registration) {
      if (!registration) {
        return;
      }

      serviceWorkerUrl = swUrl;
      serviceWorkerRegistration = registration;
      startPeriodicServiceWorkerUpdates(swUrl, registration);
    }
  });
}

export function registerAppServiceWorker(): void {
  if (document.readyState === 'complete') {
    registerAppServiceWorkerNow();

    return;
  }

  window.addEventListener('load', registerAppServiceWorkerNow, { once: true });
}
