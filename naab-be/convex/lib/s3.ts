import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { AppError, ERROR_CODES } from "./errors";

const PRESIGNED_PUT_TTL_SECONDS = 60 * 15;
const PRESIGNED_GET_TTL_SECONDS = 60 * 15;
const TEST_S3_PUBLIC_BASE_URL = "https://s3.test";
export const IMMUTABLE_PUBLIC_ASSET_CACHE_CONTROL =
  "public, max-age=31536000, immutable";

let cachedClient: S3Client | null = null;

function isTestRuntime(): boolean {
  return process.env.NODE_ENV === "test" || process.env.VITEST === "true";
}

function inferTestContentType(key: string): string {
  const lower = key.toLowerCase();
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) {
    return "image/jpeg";
  }
  if (lower.endsWith(".png")) {
    return "image/png";
  }
  if (lower.endsWith(".webp")) {
    return "image/webp";
  }
  if (lower.endsWith(".gif")) {
    return "image/gif";
  }
  if (lower.endsWith(".pdf")) {
    return "application/pdf";
  }
  if (lower.endsWith(".gz")) {
    return "application/gzip";
  }
  if (lower.endsWith(".json")) {
    return "application/json";
  }
  return "application/octet-stream";
}

export interface AwsS3Config {
  region: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
}

export function buildPresignedPutObjectHeaders(args: {
  contentType: string;
  cacheControl?: string;
}): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": args.contentType || "application/octet-stream",
  };

  if (args.cacheControl) {
    headers["Cache-Control"] = args.cacheControl;
  }

  return headers;
}

export function buildDefaultS3PublicBaseUrl(args: {
  region: string;
  bucket: string;
}): string {
  return `https://${args.bucket}.s3.${args.region}.amazonaws.com`;
}

function resolveAwsS3BucketName(): string | undefined {
  const primary = process.env.AWS_S3_BUCKET?.trim();
  if (primary) {
    return primary;
  }
  const bootstrap = process.env.BOOTSTRAP_BUCKET?.trim();
  if (bootstrap) {
    return bootstrap;
  }
  return undefined;
}

export function resolveS3PublicBaseUrl(args: {
  configuredBaseUrl?: string | null;
  region?: string | null;
  bucket?: string | null;
  testRuntime?: boolean;
}): string | null {
  const configuredBaseUrl = args.configuredBaseUrl?.trim();
  if (configuredBaseUrl) {
    return configuredBaseUrl.replace(/\/$/, "");
  }

  if (args.testRuntime) {
    return TEST_S3_PUBLIC_BASE_URL;
  }

  const region = args.region?.trim();
  const bucket = args.bucket?.trim();
  if (region && bucket) {
    return buildDefaultS3PublicBaseUrl({ region, bucket });
  }

  return null;
}

export function getS3PublicBaseUrl(): string | null {
  return resolveS3PublicBaseUrl({
    configuredBaseUrl: process.env.S3_PUBLIC_URL_BASE,
    region: process.env.AWS_REGION,
    bucket: resolveAwsS3BucketName(),
    testRuntime: isTestRuntime(),
  });
}

export function publicUrlForS3ObjectKey(key: string): string | null {
  const base = getS3PublicBaseUrl();
  if (!base) {
    return null;
  }
  const encodedKey = key
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
  return `${base}/${encodedKey}`;
}

function stripTrailingSlash(value: string): string {
  return value.replace(/\/$/, "");
}

/**
 * Ensures a stored asset URL points at this deployment's public object base (S3 or CDN).
 * Used to prevent bypassing presigned uploads via direct mutations.
 */
export function assertAssetUrlMatchesS3PublicBase(
  urlString: string,
  baseUrl: string,
): void {
  const base = stripTrailingSlash(baseUrl.trim());
  if (!base) {
    throw new AppError(ERROR_CODES.INTERNAL);
  }

  let parsedUrl: URL;
  let parsedBase: URL;
  try {
    parsedUrl = new URL(urlString);
    parsedBase = new URL(base);
  } catch {
    throw new AppError(ERROR_CODES.INTERNAL);
  }

  if (parsedUrl.username || parsedUrl.password) {
    throw new AppError(ERROR_CODES.INTERNAL);
  }
  if (parsedUrl.search || parsedUrl.hash) {
    throw new AppError(ERROR_CODES.INTERNAL);
  }

  const basePrefix = stripTrailingSlash(
    parsedBase.origin + parsedBase.pathname,
  );
  const assetPrefix = stripTrailingSlash(
    parsedUrl.origin + parsedUrl.pathname,
  );

  if (
    assetPrefix !== basePrefix &&
    !assetPrefix.startsWith(`${basePrefix}/`)
  ) {
    throw new AppError(ERROR_CODES.INTERNAL);
  }
}

export function assertConfiguredPublicAssetUrl(urlString: string): void {
  const base = getS3PublicBaseUrl();
  if (!base) {
    throw new AppError(ERROR_CODES.INTERNAL);
  }
  assertAssetUrlMatchesS3PublicBase(urlString, base);
}

export function requireAwsS3Config(): AwsS3Config {
  const region = process.env.AWS_REGION?.trim();
  const bucket = resolveAwsS3BucketName();
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY?.trim();
  if (!region || !bucket || !accessKeyId || !secretAccessKey) {
    throw new AppError(ERROR_CODES.INTERNAL);
  }
  return { region, bucket, accessKeyId, secretAccessKey };
}

export function getS3Client(): S3Client {
  const { region, accessKeyId, secretAccessKey } = requireAwsS3Config();
  if (!cachedClient) {
    cachedClient = new S3Client({
      region,
      credentials: { accessKeyId, secretAccessKey },
    });
  }
  return cachedClient;
}

export function getS3BucketName(): string {
  return requireAwsS3Config().bucket;
}

export async function presignPutObject(args: {
  key: string;
  contentType: string;
  cacheControl?: string;
}): Promise<string> {
  if (isTestRuntime()) {
    return `${TEST_S3_PUBLIC_BASE_URL}/upload/${encodeURIComponent(args.key)}`;
  }

  const bucket = getS3BucketName();
  const client = getS3Client();
  const headers = buildPresignedPutObjectHeaders(args);
  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: args.key,
    ContentType: headers["Content-Type"],
    ...(headers["Cache-Control"]
      ? { CacheControl: headers["Cache-Control"] }
      : {}),
  });
  return await getSignedUrl(client, command, {
    expiresIn: PRESIGNED_PUT_TTL_SECONDS,
  });
}

export async function presignGetObject(
  key: string,
  expiresInSeconds: number = PRESIGNED_GET_TTL_SECONDS,
): Promise<string> {
  if (isTestRuntime()) {
    return `${TEST_S3_PUBLIC_BASE_URL}/signed/${encodeURIComponent(key)}`;
  }

  const bucket = getS3BucketName();
  const client = getS3Client();
  const command = new GetObjectCommand({
    Bucket: bucket,
    Key: key,
  });
  return await getSignedUrl(client, command, { expiresIn: expiresInSeconds });
}

export async function headObject(key: string): Promise<{
  contentType: string | undefined;
  contentLength: number | undefined;
}> {
  if (isTestRuntime()) {
    return {
      contentType: inferTestContentType(key),
      contentLength: 1024,
    };
  }

  const bucket = getS3BucketName();
  const client = getS3Client();
  const result = await client.send(
    new HeadObjectCommand({ Bucket: bucket, Key: key }),
  );
  return {
    contentType: result.ContentType,
    contentLength:
      result.ContentLength !== undefined
        ? Number(result.ContentLength)
        : undefined,
  };
}

export async function deleteObject(key: string): Promise<void> {
  if (isTestRuntime()) {
    return;
  }

  const bucket = getS3BucketName();
  const client = getS3Client();
  await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
}

export async function putObjectBytes(args: {
  key: string;
  body: Uint8Array;
  contentType: string;
  cacheControl?: string;
}): Promise<void> {
  if (isTestRuntime()) {
    return;
  }

  const bucket = getS3BucketName();
  const client = getS3Client();
  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: args.key,
      Body: args.body,
      ContentType: args.contentType,
      ...(args.cacheControl ? { CacheControl: args.cacheControl } : {}),
    }),
  );
}

export async function safeDeleteObject(key: string | undefined | null) {
  if (!key) {
    return;
  }
  try {
    await deleteObject(key);
  } catch {
    void 0;
  }
}
