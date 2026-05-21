import { describe, expect, test } from 'vitest';
import { AppError } from '../convex/lib/errors';
import {
  assertAssetUrlMatchesS3PublicBase,
  buildDefaultS3PublicBaseUrl,
  publicUrlForS3ObjectKey,
  resolveS3PublicBaseUrl
} from '../convex/lib/s3';

const REGION = 'eu-central-1';
const BUCKET = 'naab-storage';

function resolveBase(
  overrides: Partial<Parameters<typeof resolveS3PublicBaseUrl>[0]> = {}
) {
  return resolveS3PublicBaseUrl({
    configuredBaseUrl: '',
    region: REGION,
    bucket: BUCKET,
    testRuntime: false,
    ...overrides
  });
}

describe('s3 public URL helpers', () => {
  test('uses an explicit public base URL without a trailing slash', () => {
    expect(
      resolveBase({ configuredBaseUrl: 'https://cdn.example.com/assets/' })
    ).toBe('https://cdn.example.com/assets');
  });

  test('derives the regional S3 bucket URL when no public base is configured', () => {
    const bucket = 'naab-convex-storage-7bf2dd50-724943580589';
    expect(resolveBase({ bucket })).toBe(
      `https://${bucket}.s3.${REGION}.amazonaws.com`
    );
  });

  test('encodes object key path segments', () => {
    expect(publicUrlForS3ObjectKey('clinics/test clinic/avatar/file name.png')).toBe(
      'https://s3.test/clinics/test%20clinic/avatar/file%20name.png'
    );
  });

  test('exposes the direct S3 bucket base builder', () => {
    expect(buildDefaultS3PublicBaseUrl({ region: REGION, bucket: BUCKET })).toBe(
      `https://${BUCKET}.s3.${REGION}.amazonaws.com`
    );
  });
});

describe('assertAssetUrlMatchesS3PublicBase', () => {
  const base = 'https://s3.test';
  const assertOk = (url: string, baseUrl: string) =>
    expect(() => assertAssetUrlMatchesS3PublicBase(url, baseUrl)).not.toThrow();
  const assertRejects = (url: string, baseUrl: string) =>
    expect(() => assertAssetUrlMatchesS3PublicBase(url, baseUrl)).toThrow(
      AppError
    );

  test.each([
    ['URLs under the configured base', `${base}/clinics/x/patient-photo/key.webp`, base],
    [
      'the base URL exactly when pathname matches',
      'https://cdn.example.com/assets',
      'https://cdn.example.com/assets/'
    ]
  ])('accepts %s', (_label, url, baseUrl) => {
    assertOk(url, baseUrl);
  });

  test.each([
    ['another origin', 'https://evil.example.com/clinics/x/key.webp'],
    ['prefix-match spoof', 'https://s3.test.evil.com/x'],
    ['query strings', `${base}/a.png?v=1`]
  ])('rejects URLs with %s', (_label, url) => {
    assertRejects(url, base);
  });
});
