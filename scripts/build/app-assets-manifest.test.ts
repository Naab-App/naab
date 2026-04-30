import { describe, expect, test } from 'bun:test';
import { collectAppAssetManifestEntries } from './app-assets-manifest';

describe('collectAppAssetManifestEntries', () => {
  test('includes emitted JS and CSS assets while excluding runtime and non-code files', () => {
    const entries = collectAppAssetManifestEntries({
      'assets/index-a1.js': { fileName: 'assets/index-a1.js' },
      'assets/patients-b2.js': { fileName: 'assets/patients-b2.js' },
      'assets/style-c3.css': { fileName: 'assets/style-c3.css' },
      'assets/index-a1.js.map': { fileName: 'assets/index-a1.js.map' },
      'assets/patients-b2.js.gz': { fileName: 'assets/patients-b2.js.gz' },
      'assets/style-c3.css.br': { fileName: 'assets/style-c3.css.br' },
      'assets/logo-d4.svg': { fileName: 'assets/logo-d4.svg' },
      'sw.js': { fileName: 'sw.js' },
      'workbox-abc123.js': { fileName: 'workbox-abc123.js' }
    });

    expect(entries).toEqual([
      { href: '/assets/index-a1.js', type: 'script' },
      { href: '/assets/patients-b2.js', type: 'script' },
      { href: '/assets/style-c3.css', type: 'style' }
    ]);
  });
});
