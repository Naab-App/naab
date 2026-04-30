import { describe, expect, test } from 'bun:test';
import { createAppAssetWarmupRunner } from './app-asset-warmers';

describe('app asset warmers', () => {
  test('waits for LCP and idle slots before fetching manifest assets', async () => {
    const events: string[] = [];
    const fetched: string[] = [];
    const warmAppAssets = createAppAssetWarmupRunner();

    await warmAppAssets({
      isWarmupAllowed: () => true,
      waitForLargestContentfulPaint: async () => {
        events.push('lcp');
      },
      waitForWarmupSlot: async () => {
        events.push('idle');
      },
      readLoadedResourceHrefs: () => new Set(['/assets/current.js']),
      fetchJson: async (href) => {
        fetched.push(href);

        return {
          version: 1,
          assets: [
            { href: '/assets/current.js', type: 'script' },
            { href: '/assets/lazy-page.js', type: 'script' },
            { href: '/assets/lazy-style.css', type: 'style' }
          ]
        };
      },
      fetchAsset: async (href) => {
        fetched.push(href);
      }
    });

    expect(events).toEqual(['lcp', 'idle', 'idle', 'idle']);
    expect(fetched).toEqual([
      '/app-assets-manifest.json',
      '/assets/lazy-page.js',
      '/assets/lazy-style.css'
    ]);
  });

  test('does not fetch the manifest when warmup is disallowed', async () => {
    const fetched: string[] = [];
    const warmAppAssets = createAppAssetWarmupRunner();

    await warmAppAssets({
      isWarmupAllowed: () => false,
      waitForLargestContentfulPaint: async () => undefined,
      waitForWarmupSlot: async () => undefined,
      readLoadedResourceHrefs: () => new Set(),
      fetchJson: async (href) => {
        fetched.push(href);

        return { version: 1, assets: [] };
      },
      fetchAsset: async (href) => {
        fetched.push(href);
      }
    });

    expect(fetched).toEqual([]);
  });
});
