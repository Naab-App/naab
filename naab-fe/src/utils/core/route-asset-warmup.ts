type AppAssetKind = 'font' | 'image' | 'style';

interface AppAssetManifestEntry {
  bytes: number;
  href: string;
  kind: AppAssetKind;
}

interface AppAssetsManifest {
  assets: AppAssetManifestEntry[];
  buildHash: string;
  builtAt: string;
  schema: 1;
  version: string;
}

type IdleCapableWindow = Window &
  typeof globalThis & {
    requestIdleCallback?: (
      callback: () => void,
      options?: { timeout?: number }
    ) => number;
  };

const APP_ASSETS_MANIFEST_HREF = '/app-assets-manifest.json';
const ASSET_WARMUP_IDLE_TIMEOUT_MS = 5_000;
const ASSET_WARMUP_FALLBACK_DELAY_MS = 1_500;

const ASSET_WARMUP_KIND_PRIORITY: Record<AppAssetKind, number> = {
  image: 0,
  style: 1,
  font: 2
};
const CRITICAL_ASSET_HREF_PARTS = ['/shadow-shader-'];

const warmedAssetHrefs = new Set<string>();
const warmingImages = new Set<HTMLImageElement>();

let didStartRouteAssetWarmup = false;

function isAppAssetManifestEntry(
  value: unknown
): value is AppAssetManifestEntry {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const asset = value as Partial<AppAssetManifestEntry>;

  return (
    typeof asset.href === 'string' &&
    typeof asset.bytes === 'number' &&
    (asset.kind === 'font' || asset.kind === 'image' || asset.kind === 'style')
  );
}

function isAppAssetsManifest(value: unknown): value is AppAssetsManifest {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const manifest = value as Partial<AppAssetsManifest>;

  return manifest.schema === 1 && Array.isArray(manifest.assets);
}

function resolveAssetHref(href: string): string {
  return new URL(href, window.location.origin).href;
}

function scheduleAssetWarmup(callback: () => void): void {
  const idleWindow = window as IdleCapableWindow;

  if (typeof idleWindow.requestIdleCallback === 'function') {
    idleWindow.requestIdleCallback(callback, {
      timeout: ASSET_WARMUP_IDLE_TIMEOUT_MS
    });

    return;
  }

  window.setTimeout(callback, ASSET_WARMUP_FALLBACK_DELAY_MS);
}

function scheduleAfterPageLoad(callback: () => void): void {
  const runOnIdle = () => {
    scheduleAssetWarmup(callback);
  };

  if (document.readyState === 'complete') {
    runOnIdle();

    return;
  }

  window.addEventListener('load', runOnIdle, { once: true });
}

function sortAssetsForWarmup(
  assets: AppAssetManifestEntry[]
): AppAssetManifestEntry[] {
  return [...assets].sort((left, right) => {
    const priority =
      getAssetWarmupPriority(left) - getAssetWarmupPriority(right);

    return priority === 0 ? left.href.localeCompare(right.href) : priority;
  });
}

function getAssetWarmupPriority(asset: AppAssetManifestEntry): number {
  if (CRITICAL_ASSET_HREF_PARTS.some((part) => asset.href.includes(part))) {
    return -1;
  }

  return ASSET_WARMUP_KIND_PRIORITY[asset.kind];
}

async function fetchAssetsManifest(): Promise<AppAssetManifestEntry[]> {
  const response = await fetch(APP_ASSETS_MANIFEST_HREF, {
    cache: 'no-store',
    credentials: 'same-origin'
  });

  if (!response.ok) {
    return [];
  }

  const body: unknown = await response.json();

  if (!isAppAssetsManifest(body)) {
    return [];
  }

  return sortAssetsForWarmup(body.assets.filter(isAppAssetManifestEntry));
}

async function warmImageAsset(href: string): Promise<void> {
  if (typeof Image === 'undefined') {
    await warmFetchAsset(href);

    return;
  }

  const image = new Image();
  image.decoding = 'async';
  warmingImages.add(image);

  const cleanup = () => {
    warmingImages.delete(image);
  };

  if (typeof image.decode !== 'function') {
    await new Promise<void>((resolve) => {
      image.onload = () => {
        cleanup();
        resolve();
      };
      image.onerror = () => {
        cleanup();
        resolve();
      };
      image.src = href;
    });

    return;
  }

  image.src = href;
  await image.decode().catch(() => undefined);
  cleanup();
}

async function warmFetchAsset(href: string): Promise<void> {
  await fetch(href, {
    cache: 'force-cache',
    credentials: 'same-origin'
  }).catch(() => undefined);
}

async function warmAsset(asset: AppAssetManifestEntry): Promise<void> {
  const href = resolveAssetHref(asset.href);

  if (warmedAssetHrefs.has(href)) {
    return;
  }

  warmedAssetHrefs.add(href);

  if (asset.kind === 'image') {
    await warmImageAsset(href);

    return;
  }

  await warmFetchAsset(href);
}

function warmNextAsset(queue: AppAssetManifestEntry[]): void {
  scheduleAssetWarmup(() => {
    const asset = queue.shift();

    if (!asset) {
      return;
    }

    void warmAsset(asset).finally(() => {
      warmNextAsset(queue);
    });
  });
}

export function startRouteAssetWarmup(): void {
  if (
    didStartRouteAssetWarmup ||
    typeof window === 'undefined' ||
    typeof document === 'undefined'
  ) {
    return;
  }

  didStartRouteAssetWarmup = true;

  scheduleAfterPageLoad(() => {
    void fetchAssetsManifest()
      .then((assets) => {
        warmNextAsset(assets);
      })
      .catch(() => undefined);
  });
}
