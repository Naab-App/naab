import type { Plugin } from 'vite';

export interface AppVersionManifest {
  buildHash: string;
  builtAt: string;
  schema: 1;
  version: string;
}

const APP_VERSION_MANIFEST_FILE = 'version.json';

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

export function appVersionManifestPlugin(buildHash: string): Plugin {
  return {
    name: 'naab-app-version-manifest',
    apply: 'build',
    generateBundle() {
      const manifest = createAppVersionManifest(buildHash);

      this.emitFile({
        type: 'asset',
        fileName: APP_VERSION_MANIFEST_FILE,
        source: JSON.stringify(manifest, null, 2)
      });
    }
  };
}
