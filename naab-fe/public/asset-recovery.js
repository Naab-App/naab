(() => {
  const assetReloadKeyPrefix = 'naab:asset-reload-retry:';
  const assetReloadParamKey = '__asset_reload';
  const legacyAssetReloadParamKey = 'v';

  const normalizePathname = (pathname) => {
    if (pathname !== '/' && pathname.endsWith('/')) {
      return pathname.slice(0, -1);
    }

    return pathname;
  };

  const getRecoveryPathname = (pathname) => {
    return normalizePathname(pathname);
  };

  const buildRecoveryUrl = (currentUrl) => {
    const nextUrl = new URL(currentUrl);
    const recoveryValue =
      nextUrl.searchParams.get(assetReloadParamKey) ??
      nextUrl.searchParams.get(legacyAssetReloadParamKey) ??
      Date.now().toString();

    nextUrl.pathname = getRecoveryPathname(nextUrl.pathname);
    nextUrl.searchParams.delete(assetReloadParamKey);
    nextUrl.searchParams.delete(legacyAssetReloadParamKey);
    nextUrl.searchParams.set(assetReloadParamKey, recoveryValue);

    return nextUrl;
  };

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
    await Promise.allSettled(cacheKeys.map((cacheKey) => caches.delete(cacheKey)));
  };

  const reloadOnce = async () => {
    const pathname = getRecoveryPathname(window.location.pathname);
    const attemptKey = `${assetReloadKeyPrefix}${pathname}`;
    const hardAttemptKey = `${attemptKey}:hard`;

    if (sessionStorage.getItem(attemptKey) === '1') {
      if (sessionStorage.getItem(hardAttemptKey) === '1') {
        return;
      }

      sessionStorage.setItem(hardAttemptKey, '1');
      await Promise.allSettled([
        unregisterServiceWorkers(),
        clearServiceWorkerCaches()
      ]);
      window.location.reload();

      return;
    }

    sessionStorage.setItem(attemptKey, '1');
    await Promise.allSettled([
      unregisterServiceWorkers(),
      clearServiceWorkerCaches()
    ]);
    window.location.replace(buildRecoveryUrl(window.location.href).toString());
  };

  if (normalizeRecoveryUrl()) {
    return;
  }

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

      void reloadOnce();
    },
    true
  );
})();
