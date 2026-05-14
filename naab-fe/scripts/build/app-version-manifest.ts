import { Buffer } from 'node:buffer';
import type { Plugin } from 'vite';

export interface AppVersionManifest {
  buildHash: string;
  builtAt: string;
  schema: 1;
  version: string;
}

export type AppAssetKind = 'font' | 'image' | 'style';

export interface AppAssetManifestEntry {
  bytes: number;
  href: string;
  kind: AppAssetKind;
}

export interface AppAssetsManifest {
  assets: AppAssetManifestEntry[];
  buildHash: string;
  builtAt: string;
  schema: 1;
  version: string;
}

const APP_VERSION_MANIFEST_FILE = 'version.json';
const APP_ASSETS_MANIFEST_FILE = 'app-assets-manifest.json';

const ASSET_KIND_BY_EXTENSION: Record<string, AppAssetKind> = {
  '.avif': 'image',
  '.css': 'style',
  '.gif': 'image',
  '.ico': 'image',
  '.jpg': 'image',
  '.jpeg': 'image',
  '.png': 'image',
  '.svg': 'image',
  '.ttf': 'font',
  '.webp': 'image',
  '.woff': 'font',
  '.woff2': 'font'
};

export function createAppVersionManifest(
  buildHash: string,
  builtAt = new Date().toISOString()
): AppVersionManifest {
  return {
    buildHash,
    builtAt,
    schema: 1,
    version: buildHash
  };
}

function getAssetKind(fileName: string): AppAssetKind | null {
  const normalizedFileName = fileName.toLowerCase();

  if (!normalizedFileName.startsWith('assets/')) {
    return null;
  }

  const extension = Object.keys(ASSET_KIND_BY_EXTENSION).find((value) =>
    normalizedFileName.endsWith(value)
  );

  return extension ? ASSET_KIND_BY_EXTENSION[extension] : null;
}

function getAssetSourceSize(source: string | Uint8Array): number {
  return typeof source === 'string' ? Buffer.byteLength(source) : source.length;
}

export function appVersionManifestPlugin(buildHash: string): Plugin {
  return {
    name: 'naab-app-version-manifest',
    apply: 'build',
    generateBundle(_, bundle) {
      const builtAt = new Date().toISOString();
      const manifest = createAppVersionManifest(buildHash, builtAt);
      const assetsManifest: AppAssetsManifest = {
        assets: Object.values(bundle)
          .filter((asset) => asset.type === 'asset')
          .map((asset) => {
            const kind = getAssetKind(asset.fileName);

            if (!kind) {
              return null;
            }

            return {
              bytes: getAssetSourceSize(asset.source),
              href: `/${asset.fileName}`,
              kind
            } satisfies AppAssetManifestEntry;
          })
          .filter((asset): asset is AppAssetManifestEntry => asset !== null)
          .sort((left, right) => left.href.localeCompare(right.href)),
        buildHash,
        builtAt,
        schema: 1,
        version: buildHash
      };

      this.emitFile({
        type: 'asset',
        fileName: APP_VERSION_MANIFEST_FILE,
        source: JSON.stringify(manifest, null, 2)
      });

      this.emitFile({
        type: 'asset',
        fileName: APP_ASSETS_MANIFEST_FILE,
        source: JSON.stringify(assetsManifest, null, 2)
      });
    }
  };
}
