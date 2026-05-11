import { describe, expect, test } from 'vitest';
import {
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
