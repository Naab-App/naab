import {
  isRouteModuleWarmupAllowed,
  waitForLargestContentfulPaintOrTimeout,
  waitForRouteModuleWarmupSlot
} from '@/lib/routing/route-module-warmers';
import { handleRecoverableAssetLoadError } from '@/utils/core/asset-reload-recovery';

export interface AppAssetManifestEntry {
  href: string;
  type: 'script' | 'style';
}

export interface AppAssetManifest {
  version: 1;
  assets: AppAssetManifestEntry[];
}

export interface AppAssetWarmupOptions {
  manifestHref?: string;
  lcpTimeoutMs?: number;
  warmupSlotTimeoutMs?: number;
  isWarmupAllowed?: () => boolean;
  waitForLargestContentfulPaint?: (timeoutMs?: number) => Promise<void>;
  waitForWarmupSlot?: (timeoutMs?: number) => Promise<void>;
  readLoadedResourceHrefs?: () => Set<string>;
  fetchJson?: (href: string) => Promise<unknown>;
  fetchAsset?: (href: string) => Promise<unknown>;
}

const DEFAULT_ASSET_MANIFEST_HREF = '/app-assets-manifest.json';
const DEFAULT_LCP_TIMEOUT_MS = 5000;
const DEFAULT_WARMUP_SLOT_TIMEOUT_MS = 1500;

function normalizeHref(href: string): string {
  if (typeof window === 'undefined') {
    return href;
  }

  try {
    const url = new URL(href, window.location.href);

    return `${url.pathname}${url.search}`;
  } catch {
    return href;
  }
}

function isAppAssetManifest(value: unknown): value is AppAssetManifest {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }

  const record = value as { version?: unknown; assets?: unknown };

  return record.version === 1 && Array.isArray(record.assets);
}

function normalizeManifestAssets(value: unknown): AppAssetManifestEntry[] {
  if (!isAppAssetManifest(value)) {
    return [];
  }

  return value.assets.filter((asset): asset is AppAssetManifestEntry => {
    if (!asset || typeof asset !== 'object' || Array.isArray(asset)) {
      return false;
    }

    const record = asset as { href?: unknown; type?: unknown };

    return (
      typeof record.href === 'string' &&
      (record.type === 'script' || record.type === 'style')
    );
  });
}

function readLoadedResourceHrefs(): Set<string> {
  if (typeof performance === 'undefined') {
    return new Set();
  }

  return new Set(
    performance
      .getEntriesByType('resource')
      .map((entry) => normalizeHref(entry.name))
  );
}

async function fetchJson(href: string): Promise<unknown> {
  const response = await fetch(href, {
    cache: 'no-cache',
    credentials: 'same-origin'
  });

  if (!response.ok) {
    return null;
  }

  return await response.json();
}

async function fetchAsset(href: string): Promise<unknown> {
  const response = await fetch(href, {
    cache: 'force-cache',
    credentials: 'same-origin'
  });

  if (!response.ok) {
    throw new Error(`Asset warmup failed for ${href}: ${response.status}`);
  }

  return response;
}

export function createAppAssetWarmupRunner() {
  let sessionAssetWarmupComplete = false;
  let sessionAssetWarmupRunning = false;

  return async function warmAppAssetsInIdleBatches(
    options: AppAssetWarmupOptions = {}
  ): Promise<void> {
    const isWarmupAllowed =
      options.isWarmupAllowed ?? isRouteModuleWarmupAllowed;

    if (
      sessionAssetWarmupComplete ||
      sessionAssetWarmupRunning ||
      !isWarmupAllowed()
    ) {
      return;
    }

    sessionAssetWarmupRunning = true;

    try {
      const waitForLargestContentfulPaint =
        options.waitForLargestContentfulPaint ??
        waitForLargestContentfulPaintOrTimeout;
      const waitForWarmupSlot =
        options.waitForWarmupSlot ?? waitForRouteModuleWarmupSlot;
      const readResources =
        options.readLoadedResourceHrefs ?? readLoadedResourceHrefs;
      const loadJson = options.fetchJson ?? fetchJson;
      const loadAsset = options.fetchAsset ?? fetchAsset;
      const manifestHref = options.manifestHref ?? DEFAULT_ASSET_MANIFEST_HREF;

      await waitForLargestContentfulPaint(
        options.lcpTimeoutMs ?? DEFAULT_LCP_TIMEOUT_MS
      );

      if (!isWarmupAllowed()) {
        return;
      }

      await waitForWarmupSlot(
        options.warmupSlotTimeoutMs ?? DEFAULT_WARMUP_SLOT_TIMEOUT_MS
      );

      if (!isWarmupAllowed()) {
        return;
      }

      const manifest = await loadJson(manifestHref).catch(() => null);
      const loadedResourceHrefs = readResources();
      const warmedHrefs = new Set<string>();

      for (const asset of normalizeManifestAssets(manifest)) {
        const normalizedHref = normalizeHref(asset.href);
        if (
          warmedHrefs.has(normalizedHref) ||
          loadedResourceHrefs.has(normalizedHref)
        ) {
          continue;
        }

        await waitForWarmupSlot(
          options.warmupSlotTimeoutMs ?? DEFAULT_WARMUP_SLOT_TIMEOUT_MS
        );

        if (!isWarmupAllowed()) {
          return;
        }

        warmedHrefs.add(normalizedHref);
        await loadAsset(asset.href).catch(handleRecoverableAssetLoadError);
      }

      sessionAssetWarmupComplete = true;
    } finally {
      sessionAssetWarmupRunning = false;
    }
  };
}

export const warmAppAssetsInIdleBatches = createAppAssetWarmupRunner();
