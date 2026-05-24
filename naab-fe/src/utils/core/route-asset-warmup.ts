import {
  scheduleAfterPageLoad,
  scheduleIdle
} from '@/utils/core/loaders/route-warmup-idle';

type AppAssetKind = 'font' | 'image' | 'style';

interface AppAssetManifestEntry {
  bytes: number;
  href: string;
  kind: AppAssetKind;
}

interface AppAssetsManifest {
  assets: AppAssetManifestEntry[];
  schema: 1;
}

const APP_ASSETS_MANIFEST_HREF = '/app-assets-manifest.json';

const ASSET_WARMUP_KIND_PRIORITY: Record<AppAssetKind, number> = {
  image: 0,
  style: 1,
  font: 2
};

const ASSET_KINDS = new Set<AppAssetKind>(['font', 'image', 'style']);

const warmedAssetHrefs = new Set<string>();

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
    typeof asset.kind === 'string' &&
    ASSET_KINDS.has(asset.kind)
  );
}

function isAppAssetsManifest(value: unknown): value is AppAssetsManifest {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const manifest = value as Partial<AppAssetsManifest>;

  return manifest.schema === 1 && Array.isArray(manifest.assets);
}

function sortAssetsForWarmup(
  assets: AppAssetManifestEntry[]
): AppAssetManifestEntry[] {
  return [...assets].sort((left, right) => {
    const priority =
      ASSET_WARMUP_KIND_PRIORITY[left.kind] -
      ASSET_WARMUP_KIND_PRIORITY[right.kind];

    return priority === 0 ? left.href.localeCompare(right.href) : priority;
  });
}

function resolveAssetHref(href: string): string {
  return new URL(href, window.location.origin).href;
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

  if (typeof image.decode !== 'function') {
    await new Promise<void>((resolve) => {
      image.onload = () => resolve();
      image.onerror = () => resolve();
      image.src = href;
    });

    return;
  }

  image.src = href;
  await image.decode().catch(() => undefined);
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
  scheduleIdle(() => {
    const asset = queue.shift();

    if (!asset) {
      return;
    }

    void warmAsset(asset).finally(() => warmNextAsset(queue));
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
      .then(warmNextAsset)
      .catch(() => undefined);
  });
}
