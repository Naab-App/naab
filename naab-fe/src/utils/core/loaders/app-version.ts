import { router } from '@/lib/routing/app-router';
import {
  getApplyServiceWorkerUpdate,
  probeServiceWorkerUpdate
} from '@/pwa/register';

const APP_UPDATE_RELOAD_PARAM_KEY = '__app_update';

const dynamicImportFailurePattern =
  /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS|Loading chunk \S+ failed|Failed to load module script/i;

interface AssetRecoveryState {
  moduleListenersRegistered?: boolean;
  resourceListenerRegistered?: boolean;
}

type AssetRecoveryWindow = Window & {
  __naabAssetRecovery?: AssetRecoveryState;
};

export const CURRENT_APP_VERSION = import.meta.env.VITE_BUILD_HASH || 'dev';

let isReloading = false;

function getAssetRecoveryState(): AssetRecoveryState {
  const recoveryWindow = window as AssetRecoveryWindow;

  recoveryWindow.__naabAssetRecovery ??= {};

  return recoveryWindow.__naabAssetRecovery;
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

function buildAppUpdateReloadUrl(currentUrl: string): string {
  const nextUrl = new URL(currentUrl);

  nextUrl.searchParams.set(APP_UPDATE_RELOAD_PARAM_KEY, Date.now().toString());

  return nextUrl.toString();
}

function reloadWithCacheBypass(): void {
  window.location.replace(buildAppUpdateReloadUrl(window.location.href));
}

async function ignoreCacheResetError(
  operation: () => Promise<void>
): Promise<void> {
  try {
    await operation();
  } catch {
    void 0;
  }
}

async function clearRouterCache(): Promise<void> {
  router.clearCache();
  await router.invalidate({
    sync: true,
    forcePending: true
  });
}

async function clearWorkboxCacheStorage(): Promise<void> {
  if (typeof caches === 'undefined') {
    return;
  }

  await Promise.allSettled(
    (await caches.keys()).map((cacheKey) => caches.delete(cacheKey))
  );
}

async function clearRuntimeCachesBeforeReload(): Promise<void> {
  await ignoreCacheResetError(clearRouterCache);
  await ignoreCacheResetError(clearWorkboxCacheStorage);
}

export function isRecoverableAssetLoadError(error: unknown): boolean {
  const message = getErrorMessage(error);

  if (dynamicImportFailurePattern.test(message)) {
    return true;
  }

  const stack = getErrorStack(error);

  return dynamicImportFailurePattern.test(stack);
}

async function reloadAppToLatestVersion(): Promise<void> {
  if (typeof window === 'undefined') {
    return;
  }

  if (isReloading) {
    return;
  }

  isReloading = true;

  await clearRuntimeCachesBeforeReload();

  const applyServiceWorkerUpdate = getApplyServiceWorkerUpdate();

  if (applyServiceWorkerUpdate) {
    await applyServiceWorkerUpdate(true);

    return;
  }

  reloadWithCacheBypass();
}

export async function recoverStaleBuild(): Promise<void> {
  if (typeof window === 'undefined') {
    return;
  }

  await probeServiceWorkerUpdate().catch(() => undefined);
  await reloadAppToLatestVersion();
}

function registerAssetPreloadRecovery(): void {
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

        void recoverStaleBuild();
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
    void recoverStaleBuild();
  });

  window.addEventListener('unhandledrejection', (event) => {
    if (!isRecoverableAssetLoadError(event.reason)) {
      return;
    }

    event.preventDefault();
    void recoverStaleBuild();
  });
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

registerAssetPreloadRecovery();
