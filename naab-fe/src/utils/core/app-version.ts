import { useAppUpdateStore } from '@/stores/app-update';
import { clearFrontendCachesForAppReload } from '@/utils/core/clear-frontend-caches-for-reload';

interface AppVersionCheckOptions {
  currentVersion?: string;
  force?: boolean;
  manifestHref?: string;
}

type ServiceWorkerUpdateRunner = () => Promise<void>;

const APP_VERSION_MANIFEST_HREF = '/version.json';
const APP_UPDATE_RELOAD_PARAM_KEY = '__app_update';
const RELOAD_PREP_TIMEOUT_MS = 1500;
const VERSION_CHECK_COOLDOWN_MS = 60_000;
const VERSION_MANIFEST_FETCH_TIMEOUT_MS = 12_000;

export const CURRENT_APP_VERSION = import.meta.env.VITE_BUILD_HASH || 'dev';

let serviceWorkerUpdateRunner: ServiceWorkerUpdateRunner | null = null;
let versionCheckPromise: Promise<boolean> | null = null;
let lastVersionCheckStartedAt = 0;

function normalizeVersion(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }

  const trimmed = value.trim();

  return trimmed.length > 0 ? trimmed : null;
}

function readVersionFromManifest(value: unknown): string | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null;
  }

  const record = value as { buildHash?: unknown; version?: unknown };

  return normalizeVersion(record.version) ?? normalizeVersion(record.buildHash);
}

function resolveManifestUrl(href: string): string {
  const url = new URL(href, window.location.origin);

  url.searchParams.set('t', Date.now().toString());

  return url.toString();
}

async function fetchLatestAppVersion(href: string): Promise<string | null> {
  const controller = new AbortController();
  const timeoutId =
    typeof window !== 'undefined'
      ? window.setTimeout(() => {
          controller.abort();
        }, VERSION_MANIFEST_FETCH_TIMEOUT_MS)
      : null;

  try {
    const response = await fetch(resolveManifestUrl(href), {
      cache: 'no-store',
      credentials: 'same-origin',
      signal: controller.signal,
      headers: {
        'Cache-Control': 'no-cache',
        Pragma: 'no-cache'
      }
    });

    if (!response.ok) {
      return null;
    }

    return readVersionFromManifest(await response.json());
  } catch {
    return null;
  } finally {
    if (timeoutId !== null) {
      window.clearTimeout(timeoutId);
    }
  }
}

async function runAppVersionCheck(
  options: AppVersionCheckOptions
): Promise<boolean> {
  const currentVersion = normalizeVersion(
    options.currentVersion ?? CURRENT_APP_VERSION
  );

  if (!currentVersion) {
    return false;
  }

  const latestVersion = await fetchLatestAppVersion(
    options.manifestHref ?? APP_VERSION_MANIFEST_HREF
  );

  if (!latestVersion || latestVersion === currentVersion) {
    return useAppUpdateStore.getState().updateAvailable;
  }

  useAppUpdateStore.getState().markUpdateAvailable({
    currentVersion,
    latestVersion
  });

  return true;
}

export function checkForAppVersionUpdate(
  options: AppVersionCheckOptions = {}
): Promise<boolean> {
  if (typeof window === 'undefined') {
    return Promise.resolve(false);
  }

  if (import.meta.env.DEV && !options.force) {
    return Promise.resolve(false);
  }

  const now = Date.now();
  if (
    !options.force &&
    now - lastVersionCheckStartedAt < VERSION_CHECK_COOLDOWN_MS
  ) {
    return Promise.resolve(useAppUpdateStore.getState().updateAvailable);
  }

  if (versionCheckPromise) {
    return versionCheckPromise;
  }

  lastVersionCheckStartedAt = now;
  versionCheckPromise = runAppVersionCheck(options)
    .catch(() => false)
    .finally(() => {
      versionCheckPromise = null;
    });

  return versionCheckPromise;
}

export function startAppVersionUpdateChecks(): () => void {
  if (typeof window === 'undefined' || import.meta.env.DEV) {
    return () => undefined;
  }

  const runCheck = (force = false) => {
    void checkForAppVersionUpdate({ force });
  };

  const handleVisibilityChange = () => {
    if (document.visibilityState === 'visible') {
      runCheck();
    }
  };

  const handlePageShow = () => {
    runCheck();
  };

  const handleOnline = () => {
    runCheck();
  };

  runCheck(true);
  document.addEventListener('visibilitychange', handleVisibilityChange);
  window.addEventListener('online', handleOnline);
  window.addEventListener('pageshow', handlePageShow);

  return () => {
    document.removeEventListener('visibilitychange', handleVisibilityChange);
    window.removeEventListener('online', handleOnline);
    window.removeEventListener('pageshow', handlePageShow);
  };
}

export function setServiceWorkerUpdateRunner(
  runner: ServiceWorkerUpdateRunner
): void {
  serviceWorkerUpdateRunner = runner;
}

async function runServiceWorkerUpdateRunner(): Promise<void> {
  await serviceWorkerUpdateRunner?.();
}

async function updateRegisteredServiceWorkers(): Promise<void> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return;
  }

  await Promise.allSettled(
    (await navigator.serviceWorker.getRegistrations()).map((registration) =>
      registration.update()
    )
  );
}

function buildAppUpdateReloadUrl(currentUrl: string): string {
  const nextUrl = new URL(currentUrl);

  nextUrl.searchParams.set(APP_UPDATE_RELOAD_PARAM_KEY, Date.now().toString());

  return nextUrl.toString();
}

function reloadWithCacheBypass(): void {
  window.location.replace(buildAppUpdateReloadUrl(window.location.href));
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

export async function reloadAppToLatestVersion(): Promise<void> {
  if (typeof window === 'undefined') {
    return;
  }

  const appUpdateStore = useAppUpdateStore.getState();
  if (appUpdateStore.isReloading) {
    return;
  }

  appUpdateStore.setIsReloading(true);

  await clearFrontendCachesForAppReload();

  await Promise.race([
    Promise.allSettled([
      runServiceWorkerUpdateRunner(),
      updateRegisteredServiceWorkers()
    ]),
    wait(RELOAD_PREP_TIMEOUT_MS)
  ]);

  reloadWithCacheBypass();
}

export function cleanupAppUpdateReloadSearchParam(): void {
  if (typeof window === 'undefined') {
    return;
  }

  const nextUrl = new URL(window.location.href);

  if (!nextUrl.searchParams.has(APP_UPDATE_RELOAD_PARAM_KEY)) {
    return;
  }

  nextUrl.searchParams.delete(APP_UPDATE_RELOAD_PARAM_KEY);
  window.history.replaceState(
    window.history.state,
    '',
    `${nextUrl.pathname}${nextUrl.search}${nextUrl.hash}`
  );
}
