(() => {
  const assetReloadKeyPrefix = 'naab:asset-reload-retry:';
  const assetReloadParamKey = '__asset_reload';
  const legacyAssetReloadParamKey = 'v';
  const recentAssetFailureWindowMs = 15000;
  const dynamicImportFailurePattern =
    /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS|Loading chunk \S+ failed|Failed to load module script/i;
  const tanstackPreloadAfterAssetFailurePattern =
    /Cannot read properties of undefined \(reading ['"]_nonReactive['"]\)/i;

  const getRecoveryState = () => {
    window.__naabAssetRecovery ||= {};

    return window.__naabAssetRecovery;
  };

  const normalizePathname = (pathname) => {
    if (pathname !== '/' && pathname.endsWith('/')) {
      return pathname.slice(0, -1);
    }

    return pathname;
  };

  const buildRecoveryUrl = (currentUrl) => {
    const nextUrl = new URL(currentUrl);
    const recoveryValue =
      nextUrl.searchParams.get(assetReloadParamKey) ??
      nextUrl.searchParams.get(legacyAssetReloadParamKey) ??
      Date.now().toString();

    nextUrl.pathname = normalizePathname(nextUrl.pathname);
    nextUrl.searchParams.delete(assetReloadParamKey);
    nextUrl.searchParams.delete(legacyAssetReloadParamKey);
    nextUrl.searchParams.set(assetReloadParamKey, recoveryValue);

    return nextUrl;
  };

  const isBrowserOffline = () =>
    typeof navigator !== 'undefined' && navigator.onLine === false;

  const normalizeRecoveryUrl = () => {
    const currentUrl = new URL(window.location.href);

    if (
      !currentUrl.searchParams.has(assetReloadParamKey) &&
      !currentUrl.searchParams.has(legacyAssetReloadParamKey)
    ) {
      return false;
    }

    const nextUrl = buildRecoveryUrl(currentUrl.toString());

    if (nextUrl.toString() === currentUrl.toString()) {
      return false;
    }

    window.location.replace(nextUrl.toString());

    return true;
  };

  const isHashedAsset = (url) => {
    try {
      const parsedUrl = new URL(url, window.location.href);

      return (
        parsedUrl.pathname.startsWith('/assets/') &&
        /-[A-Za-z0-9_-]+\.(?:js|css)$/i.test(parsedUrl.pathname)
      );
    } catch {
      return false;
    }
  };

  const noteAssetFailure = (url) => {
    const state = getRecoveryState();

    state.lastAssetFailureAt = Date.now();
    state.lastAssetFailureUrl = url;
  };

  const hasRecentAssetFailure = () => {
    const lastAssetFailureAt = getRecoveryState().lastAssetFailureAt;

    return (
      typeof lastAssetFailureAt === 'number' &&
      Date.now() - lastAssetFailureAt <= recentAssetFailureWindowMs
    );
  };

  const getErrorMessage = (error) => {
    if (error instanceof Error) {
      return error.message;
    }

    return String(error ?? '');
  };

  const getErrorStack = (error) => {
    if (error instanceof Error) {
      return error.stack ?? '';
    }

    return '';
  };

  const isRecoverableAssetError = (error) => {
    const message = getErrorMessage(error);
    const stack = getErrorStack(error);

    return (
      dynamicImportFailurePattern.test(message) ||
      dynamicImportFailurePattern.test(stack) ||
      ((tanstackPreloadAfterAssetFailurePattern.test(message) ||
        tanstackPreloadAfterAssetFailurePattern.test(stack)) &&
        hasRecentAssetFailure())
    );
  };

  const unregisterServiceWorkers = async () => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
      return;
    }

    const registrations = await navigator.serviceWorker.getRegistrations();
    await Promise.allSettled(
      registrations.map((registration) => registration.unregister())
    );
  };

  const clearServiceWorkerCaches = async () => {
    if (typeof caches === 'undefined') {
      return;
    }

    const cacheKeys = await caches.keys();
    await Promise.allSettled(
      cacheKeys.map((cacheKey) => caches.delete(cacheKey))
    );
  };

  const reloadOnce = async () => {
    if (isBrowserOffline()) {
      return;
    }

    const state = getRecoveryState();
    if (state.reloadStarted) {
      return;
    }

    const pathname = normalizePathname(window.location.pathname);
    const attemptKey = `${assetReloadKeyPrefix}${pathname}`;
    const hardAttemptKey = `${attemptKey}:hard`;

    if (
      sessionStorage.getItem(attemptKey) === '1' &&
      sessionStorage.getItem(hardAttemptKey) === '1'
    ) {
      return;
    }

    state.reloadStarted = true;
    await Promise.allSettled([
      unregisterServiceWorkers(),
      clearServiceWorkerCaches()
    ]);

    if (sessionStorage.getItem(attemptKey) === '1') {
      sessionStorage.setItem(hardAttemptKey, '1');
      window.location.reload();

      return;
    }

    sessionStorage.setItem(attemptKey, '1');
    window.location.replace(buildRecoveryUrl(window.location.href).toString());
  };

  if (normalizeRecoveryUrl()) {
    return;
  }

  const state = getRecoveryState();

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

        if (!targetUrl || !isHashedAsset(targetUrl)) {
          return;
        }

        noteAssetFailure(targetUrl);
        void reloadOnce();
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
    void reloadOnce();
  });

  window.addEventListener('unhandledrejection', (event) => {
    if (!isRecoverableAssetError(event.reason)) {
      return;
    }

    event.preventDefault();
    void reloadOnce();
  });
})();
