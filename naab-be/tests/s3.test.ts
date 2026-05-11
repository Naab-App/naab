import { describe, expect, test } from 'vitest';
import { AppError } from '../convex/lib/errors';
import {
  assertAssetUrlMatchesS3PublicBase,
  buildDefaultS3PublicBaseUrl,
  publicUrlForS3ObjectKey,
  resolveS3PublicBaseUrl
} from '../convex/lib/s3';

describe('s3 public URL helpers', () => {
  test('uses an explicit public base URL without a trailing slash', () => {
    expect(
      resolveS3PublicBaseUrl({
        configuredBaseUrl: 'https://cdn.example.com/assets/',
        region: 'eu-central-1',
        bucket: 'naab-storage',
        testRuntime: false
      })
    ).toBe('https://cdn.example.com/assets');
  });

  test('derives the regional S3 bucket URL when no public base is configured', () => {
    expect(
      resolveS3PublicBaseUrl({
        configuredBaseUrl: '',
        region: 'eu-central-1',
        bucket: 'naab-convex-storage-7bf2dd50-724943580589',
        testRuntime: false
      })
    ).toBe(
      'https://naab-convex-storage-7bf2dd50-724943580589.s3.eu-central-1.amazonaws.com'
    );
  });

  test('encodes object key path segments', () => {
    expect(publicUrlForS3ObjectKey('clinics/test clinic/avatar/file name.png')).toBe(
      'https://s3.test/clinics/test%20clinic/avatar/file%20name.png'
    );
  });

  test('exposes the direct S3 bucket base builder', () => {
    expect(
      buildDefaultS3PublicBaseUrl({
        region: 'eu-central-1',
        bucket: 'naab-storage'
      })
    ).toBe('https://naab-storage.s3.eu-central-1.amazonaws.com');
  });
});

describe('assertAssetUrlMatchesS3PublicBase', () => {
  const base = 'https://s3.test';

  test('accepts URLs under the configured base', () => {
    expect(() =>
      assertAssetUrlMatchesS3PublicBase(
        `${base}/clinics/x/patient-photo/key.webp`,
        base
      )
    ).not.toThrow();
  });

  test('accepts the base URL exactly when pathname matches', () => {
    expect(() =>
      assertAssetUrlMatchesS3PublicBase(
        'https://cdn.example.com/assets',
        'https://cdn.example.com/assets/'
      )
    ).not.toThrow();
  });

  test('rejects URLs on another origin', () => {
    expect(() =>
      assertAssetUrlMatchesS3PublicBase(
        'https://evil.example.com/clinics/x/key.webp',
        base
      )
    ).toThrow(AppError);
  });

  test('rejects URLs that only prefix-match the base string', () => {
    expect(() =>
      assertAssetUrlMatchesS3PublicBase(
        'https://s3.test.evil.com/x',
        base
      )
    ).toThrow(AppError);
  });

  test('rejects URLs with query strings', () => {
    expect(() =>
      assertAssetUrlMatchesS3PublicBase(`${base}/a.png?v=1`, base)
    ).toThrow(AppError);
  });
});
