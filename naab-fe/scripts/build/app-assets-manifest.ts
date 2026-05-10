import type { Plugin } from 'vite';

export interface AppAssetManifestEntry {
  href: string;
  type: 'script' | 'style';
}

export interface AppAssetManifest {
  version: 1;
  assets: AppAssetManifestEntry[];
}

interface BundleOutputLike {
  fileName?: string;
}

const APP_ASSETS_MANIFEST_FILE = 'app-assets-manifest.json';
const CODE_ASSET_EXTENSIONS = new Set(['.js', '.css']);
const COMPRESSED_OR_MAP_EXTENSIONS = ['.map', '.gz', '.br'];

function normalizeBundleFileName(fileName: string): string {
  return fileName.replace(/\\/g, '/');
}

function getCodeAssetType(
  fileName: string
): AppAssetManifestEntry['type'] | null {
  if (fileName.endsWith('.js')) {
    return 'script';
  }

  if (fileName.endsWith('.css')) {
    return 'style';
  }

  return null;
}

function isRuntimeGeneratedAsset(fileName: string): boolean {
  const baseName = fileName.split('/').pop() ?? fileName;

  return baseName === 'sw.js' || baseName.startsWith('workbox-');
}

function isPrewarmableCodeAsset(fileName: string): boolean {
  if (
    COMPRESSED_OR_MAP_EXTENSIONS.some((extension) =>
      fileName.endsWith(extension)
    )
  ) {
    return false;
  }

  if (isRuntimeGeneratedAsset(fileName)) {
    return false;
  }

  return [...CODE_ASSET_EXTENSIONS].some((extension) =>
    fileName.endsWith(extension)
  );
}

export function collectAppAssetManifestEntries(
  bundle: Record<string, BundleOutputLike>
): AppAssetManifestEntry[] {
  return Object.values(bundle)
    .map((output) => output.fileName)
    .filter((fileName): fileName is string => !!fileName)
    .map(normalizeBundleFileName)
    .filter(isPrewarmableCodeAsset)
    .sort((a, b) => a.localeCompare(b))
    .map((fileName) => ({
      href: `/${fileName}`,
      type: getCodeAssetType(fileName) ?? 'script'
    }));
}

export function createAppAssetsManifest(
  bundle: Record<string, BundleOutputLike>
): AppAssetManifest {
  return {
    version: 1,
    assets: collectAppAssetManifestEntries(bundle)
  };
}

export function appAssetsManifestPlugin(): Plugin {
  return {
    name: 'naab-app-assets-manifest',
    apply: 'build',
    generateBundle(_options, bundle) {
      const manifest = createAppAssetsManifest(bundle);

      this.emitFile({
        type: 'asset',
        fileName: APP_ASSETS_MANIFEST_FILE,
        source: JSON.stringify(manifest, null, 2)
      });
    }
  };
}
