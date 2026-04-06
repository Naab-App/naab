import { describe, expect, test } from 'bun:test';

import {
  buildDnsPrefetchHref,
  getConnectionWarmupOrigin
} from './network-warmup';

describe('network warmup helpers', () => {
  test('extracts the origin from http and https URLs', () => {
    expect(getConnectionWarmupOrigin('https://api.naab-app.com')).toBe(
      'https://api.naab-app.com'
    );
    expect(getConnectionWarmupOrigin('https://api.naab-app.com/v1')).toBe(
      'https://api.naab-app.com'
    );
    expect(getConnectionWarmupOrigin('http://localhost:5050/api')).toBe(
      'http://localhost:5050'
    );
  });

  test('rejects unsupported or invalid URLs', () => {
    expect(getConnectionWarmupOrigin('/api')).toBeNull();
    expect(getConnectionWarmupOrigin('not-a-url')).toBeNull();
    expect(getConnectionWarmupOrigin('ws://localhost:3000')).toBeNull();
  });

  test('builds a dns-prefetch host from an origin', () => {
    expect(buildDnsPrefetchHref('https://api.naab-app.com')).toBe(
      '//api.naab-app.com'
    );
    expect(buildDnsPrefetchHref('http://localhost:5050')).toBe(
      '//localhost'
    );
  });
});
