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
  const win = window as AssetRecoveryWindow;
  win.__naabAssetRecovery ??= {};

  return win.__naabAssetRecovery;
}

function isHashedBuildAssetUrl(url: string): boolean {
  try {
    const parsed = new URL(url, window.location.href);

    return (
      parsed.pathname.startsWith('/assets/') &&
      /-[A-Za-z0-9_-]+\.(?:js|css)$/i.test(parsed.pathname)
    );
  } catch {
    return false;
  }
}

function getErrorText(error: unknown): string {
  if (error instanceof Error) {
    return `${error.message}\n${error.stack ?? ''}`;
  }

  return String(error ?? '');
}

function getFailedAssetUrl(target: EventTarget | null): string | null {
  if (target instanceof HTMLScriptElement) {
    return target.src || null;
  }

  if (target instanceof HTMLLinkElement) {
    return target.href || null;
  }

  return null;
}

function reloadWithCacheBypass(): void {
  const nextUrl = new URL(window.location.href);
  nextUrl.searchParams.set(APP_UPDATE_RELOAD_PARAM_KEY, Date.now().toString());
  window.location.replace(nextUrl.toString());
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

  const keys = await caches.keys();
  await Promise.allSettled(keys.map((key) => caches.delete(key)));
}

async function clearRuntimeCachesBeforeReload(): Promise<void> {
  try {
    await clearRouterCache();
  } catch {
    void 0;
  }

  try {
    await clearWorkboxCacheStorage();
  } catch {
    void 0;
  }
}

export function isRecoverableAssetLoadError(error: unknown): boolean {
  return dynamicImportFailurePattern.test(getErrorText(error));
}

async function reloadAppToLatestVersion(): Promise<void> {
  if (typeof window === 'undefined' || isReloading) {
    return;
  }

  isReloading = true;

  await clearRuntimeCachesBeforeReload();

  const applyUpdate = getApplyServiceWorkerUpdate();

  if (applyUpdate) {
    await applyUpdate(true);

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
        const url = getFailedAssetUrl(event.target);

        if (url && isHashedBuildAssetUrl(url)) {
          void recoverStaleBuild();
        }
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
