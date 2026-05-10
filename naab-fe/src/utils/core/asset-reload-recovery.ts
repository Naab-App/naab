import { normalizePathname } from '@/utils/core/pathname';

interface AssetRecoveryState {
  lastAssetFailureAt?: number;
  lastAssetFailureUrl?: string;
  moduleListenersRegistered?: boolean;
  reloadStarted?: boolean;
  resourceListenerRegistered?: boolean;
}

type AssetRecoveryWindow = Window & {
  __naabAssetRecovery?: AssetRecoveryState;
};

const ASSET_RELOAD_PARAM_KEY = '__asset_reload';
const LEGACY_ASSET_RELOAD_PARAM_KEY = 'v';
const ASSET_RELOAD_STORAGE_KEY_PREFIX = 'naab:asset-reload-retry:';
const ASSET_RELOAD_BUILD_TOKEN = import.meta.env.VITE_BUILD_HASH || 'dev';
const RECENT_ASSET_FAILURE_WINDOW_MS = 15_000;
const dynamicImportFailurePattern =
  /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS|Loading chunk \S+ failed|Failed to load module script/i;
const assetWarmupFailurePattern =
  /Asset warmup failed for \/assets\/.*: (?:404|410)/i;
const tanstackPreloadAfterAssetFailurePattern =
  /Cannot read properties of undefined \(reading ['"]_nonReactive['"]\)/i;

function getAssetRecoveryState(): AssetRecoveryState {
  const recoveryWindow = window as AssetRecoveryWindow;

  recoveryWindow.__naabAssetRecovery ??= {};

  return recoveryWindow.__naabAssetRecovery;
}

function isBrowserOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

function isHashedBuildAssetUrl(url: string): boolean {
  try {
    const parsedUrl = new URL(url, window.location.href);

    return (
      parsedUrl.pathname.startsWith('/assets/') &&
      /-[A-Za-z0-9_-]+\.(?:js|css)$/i.test(parsedUrl.pathname)
    );
  } catch {
    return false;
  }
}

function noteHashedAssetFailure(url?: string): void {
  const state = getAssetRecoveryState();

  state.lastAssetFailureAt = Date.now();
  state.lastAssetFailureUrl = url;
}

function hasRecentHashedAssetFailure(): boolean {
  const lastFailureAt = getAssetRecoveryState().lastAssetFailureAt;

  return (
    typeof lastFailureAt === 'number' &&
    Date.now() - lastFailureAt <= RECENT_ASSET_FAILURE_WINDOW_MS
  );
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return String(error ?? '');
}

function getErrorStack(error: unknown): string {
  if (error instanceof Error) {
    return error.stack ?? '';
  }

  return '';
}

function getAssetReloadAttemptKey(pathname: string): string {
  return `${ASSET_RELOAD_STORAGE_KEY_PREFIX}${ASSET_RELOAD_BUILD_TOKEN}:${normalizePathname(
    pathname
  )}`;
}

function getInlineAssetReloadAttemptKey(pathname: string): string {
  return `${ASSET_RELOAD_STORAGE_KEY_PREFIX}${normalizePathname(pathname)}`;
}

async function clearServiceWorkerCaches(): Promise<void> {
  if (typeof caches === 'undefined') {
    return;
  }

  await Promise.allSettled(
    (await caches.keys()).map((cacheKey) => caches.delete(cacheKey))
  );
}

async function unregisterServiceWorkers(): Promise<void> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return;
  }

  await Promise.allSettled(
    (await navigator.serviceWorker.getRegistrations()).map((registration) =>
      registration.unregister()
    )
  );
}

function buildRecoveryUrl(currentUrl: string): URL {
  const nextUrl = new URL(currentUrl);
  const recoveryValue =
    nextUrl.searchParams.get(ASSET_RELOAD_PARAM_KEY) ??
    nextUrl.searchParams.get(LEGACY_ASSET_RELOAD_PARAM_KEY) ??
    Date.now().toString();

  nextUrl.pathname = normalizePathname(nextUrl.pathname);
  nextUrl.searchParams.delete(ASSET_RELOAD_PARAM_KEY);
  nextUrl.searchParams.delete(LEGACY_ASSET_RELOAD_PARAM_KEY);
  nextUrl.searchParams.set(ASSET_RELOAD_PARAM_KEY, recoveryValue);

  return nextUrl;
}

async function reloadToLatestBuildOnce(): Promise<boolean> {
  if (typeof window === 'undefined' || isBrowserOffline()) {
    return false;
  }

  const state = getAssetRecoveryState();
  if (state.reloadStarted) {
    return true;
  }

  const attemptKey = getAssetReloadAttemptKey(window.location.pathname);
  const hardAttemptKey = `${attemptKey}:hard`;
  const inlineAttemptKey = getInlineAssetReloadAttemptKey(
    window.location.pathname
  );
  const inlineHardAttemptKey = `${inlineAttemptKey}:hard`;
  const hasAttempted =
    sessionStorage.getItem(attemptKey) === '1' ||
    sessionStorage.getItem(inlineAttemptKey) === '1';
  const hasHardAttempted =
    sessionStorage.getItem(hardAttemptKey) === '1' ||
    sessionStorage.getItem(inlineHardAttemptKey) === '1';

  if (hasAttempted && hasHardAttempted) {
    return false;
  }

  state.reloadStarted = true;
  sessionStorage.setItem(attemptKey, '1');
  sessionStorage.setItem(inlineAttemptKey, '1');
  await Promise.allSettled([
    unregisterServiceWorkers(),
    clearServiceWorkerCaches()
  ]);

  if (hasAttempted) {
    sessionStorage.setItem(hardAttemptKey, '1');
    sessionStorage.setItem(inlineHardAttemptKey, '1');
    window.location.reload();

    return true;
  }

  window.location.replace(buildRecoveryUrl(window.location.href).toString());

  return true;
}

export function isRecoverableAssetLoadError(error: unknown): boolean {
  const message = getErrorMessage(error);

  if (
    dynamicImportFailurePattern.test(message) ||
    assetWarmupFailurePattern.test(message)
  ) {
    return true;
  }

  if (
    tanstackPreloadAfterAssetFailurePattern.test(message) &&
    hasRecentHashedAssetFailure()
  ) {
    return true;
  }

  const stack = getErrorStack(error);

  return (
    dynamicImportFailurePattern.test(stack) ||
    assetWarmupFailurePattern.test(stack) ||
    (tanstackPreloadAfterAssetFailurePattern.test(stack) &&
      hasRecentHashedAssetFailure())
  );
}

export function handleRecoverableAssetLoadError(error: unknown): void {
  if (!isRecoverableAssetLoadError(error)) {
    return;
  }

  void reloadToLatestBuildOnce();
}

export function clearAssetReloadSessionFlags(): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    const pathname = normalizePathname(window.location.pathname);
    const attemptKey = getAssetReloadAttemptKey(pathname);
    const inlineAttemptKey = getInlineAssetReloadAttemptKey(pathname);

    sessionStorage.removeItem(attemptKey);
    sessionStorage.removeItem(`${attemptKey}:hard`);
    sessionStorage.removeItem(inlineAttemptKey);
    sessionStorage.removeItem(`${inlineAttemptKey}:hard`);
  } catch {
    void 0;
  }
}

export function cleanupAssetReloadSearchParam(): void {
  if (typeof window === 'undefined') {
    return;
  }

  const nextUrl = new URL(window.location.href);
  const hasAssetReloadParam = nextUrl.searchParams.has(ASSET_RELOAD_PARAM_KEY);
  const legacyValue = nextUrl.searchParams.get(LEGACY_ASSET_RELOAD_PARAM_KEY);
  const hasLegacyReloadParam = !!legacyValue && /^\d{10,}$/.test(legacyValue);

  if (!hasAssetReloadParam && !hasLegacyReloadParam) {
    return;
  }

  nextUrl.searchParams.delete(ASSET_RELOAD_PARAM_KEY);
  if (hasLegacyReloadParam) {
    nextUrl.searchParams.delete(LEGACY_ASSET_RELOAD_PARAM_KEY);
  }

  window.history.replaceState(
    window.history.state,
    '',
    `${nextUrl.pathname}${nextUrl.search}${nextUrl.hash}`
  );
}

export function registerAssetPreloadRecovery(): void {
  if (typeof window === 'undefined') {
    return;
  }

  const state = getAssetRecoveryState();

  if (!state.resourceListenerRegistered) {
    state.resourceListenerRegistered = true;
    window.addEventListener(
      'error',
      (event) => {
        const target = event.target;

        if (
          !(target instanceof HTMLScriptElement) &&
          !(target instanceof HTMLLinkElement)
        ) {
          return;
        }

        const targetUrl =
          target instanceof HTMLScriptElement ? target.src : target.href;

        if (!targetUrl || !isHashedBuildAssetUrl(targetUrl)) {
          return;
        }

        noteHashedAssetFailure(targetUrl);
        void reloadToLatestBuildOnce();
      },
      true
    );
  }

  if (state.moduleListenersRegistered) {
    return;
  }

  state.moduleListenersRegistered = true;
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();
    void reloadToLatestBuildOnce();
  });

  window.addEventListener('unhandledrejection', (event) => {
    if (!isRecoverableAssetLoadError(event.reason)) {
      return;
    }

    event.preventDefault();
    void reloadToLatestBuildOnce();
  });
}
