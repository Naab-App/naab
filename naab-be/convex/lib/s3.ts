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

const TEST_EXT_CONTENT_TYPES: ReadonlyArray<readonly [string, string]> = [
  [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"],
  [".png", "image/png"],
  [".webp", "image/webp"],
  [".gif", "image/gif"],
  [".pdf", "application/pdf"],
  [".gz", "application/gzip"],
  [".json", "application/json"],
];

const trimTrailingSlash = (value: string) => value.replace(/\/$/, "");

let cachedS3Client: S3Client | null = null;

const isTestRuntime = () =>
  process.env.NODE_ENV === "test" || process.env.VITEST === "true";

function inferTestContentType(key: string): string {
  const lower = key.toLowerCase();
  for (const [ext, contentType] of TEST_EXT_CONTENT_TYPES) {
    if (lower.endsWith(ext)) {
      return contentType;
    }
  }
  return "application/octet-stream";
}

function resolveAwsS3BucketName(): string | undefined {
  return (
    process.env.AWS_S3_BUCKET?.trim() ||
    process.env.BOOTSTRAP_BUCKET?.trim() ||
    undefined
  );
}

function resolveAwsS3Config() {
  const region = process.env.AWS_REGION?.trim();
  const bucket = resolveAwsS3BucketName();
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY?.trim();
  if (!region || !bucket || !accessKeyId || !secretAccessKey) {
    throw new AppError(ERROR_CODES.INTERNAL);
  }
  return { region, bucket, accessKeyId, secretAccessKey };
}

function getAwsS3() {
  const config = resolveAwsS3Config();
  cachedS3Client ??= new S3Client({
    region: config.region,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
  });
  return { client: cachedS3Client, bucket: config.bucket };
}

export function buildPresignedPutObjectHeaders(args: {
  contentType: string;
  cacheControl?: string;
}): Record<string, string> {
  return {
    "Content-Type": args.contentType || "application/octet-stream",
    ...(args.cacheControl ? { "Cache-Control": args.cacheControl } : {}),
  };
}

export function buildDefaultS3PublicBaseUrl(args: {
  region: string;
  bucket: string;
}): string {
  return `https://${args.bucket}.s3.${args.region}.amazonaws.com`;
}

export function resolveS3PublicBaseUrl(args: {
  configuredBaseUrl?: string | null;
  region?: string | null;
  bucket?: string | null;
  testRuntime?: boolean;
}): string | null {
  const configuredBaseUrl = args.configuredBaseUrl?.trim();
  if (configuredBaseUrl) {
    return trimTrailingSlash(configuredBaseUrl);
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

function getS3PublicBaseUrl(): string | null {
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

export function assertAssetUrlMatchesS3PublicBase(
  urlString: string,
  baseUrl: string,
): void {
  const base = trimTrailingSlash(baseUrl.trim());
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

  if (
    parsedUrl.username ||
    parsedUrl.password ||
    parsedUrl.search ||
    parsedUrl.hash
  ) {
    throw new AppError(ERROR_CODES.INTERNAL);
  }

  const basePrefix = trimTrailingSlash(parsedBase.origin + parsedBase.pathname);
  const assetPrefix = trimTrailingSlash(parsedUrl.origin + parsedUrl.pathname);
  if (assetPrefix !== basePrefix && !assetPrefix.startsWith(`${basePrefix}/`)) {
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

export function normalizeOptionalPublicAssetUrl(
  value: string | null | undefined
): string | undefined {
  if (value === null || value === undefined) {
    return undefined;
  }

  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return undefined;
  }

  assertConfiguredPublicAssetUrl(trimmed);

  return trimmed;
}

export async function presignPutObject(args: {
  key: string;
  contentType: string;
  cacheControl?: string;
}): Promise<string> {
  if (isTestRuntime()) {
    return `${TEST_S3_PUBLIC_BASE_URL}/upload/${encodeURIComponent(args.key)}`;
  }

  const { client, bucket } = getAwsS3();
  const headers = buildPresignedPutObjectHeaders(args);
  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: args.key,
    ContentType: headers["Content-Type"],
    ...(headers["Cache-Control"]
      ? { CacheControl: headers["Cache-Control"] }
      : {}),
  });
  return getSignedUrl(client, command, {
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

  const { client, bucket } = getAwsS3();
  return getSignedUrl(
    client,
    new GetObjectCommand({ Bucket: bucket, Key: key }),
    { expiresIn: expiresInSeconds },
  );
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

  const { client, bucket } = getAwsS3();
  const result = await client.send(
    new HeadObjectCommand({ Bucket: bucket, Key: key }),
  );
  return {
    contentType: result.ContentType,
    contentLength: result.ContentLength,
  };
}

async function deleteObject(key: string): Promise<void> {
  if (isTestRuntime()) {
    return;
  }

  const { client, bucket } = getAwsS3();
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

  const { client, bucket } = getAwsS3();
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
    // best-effort cleanup
  }
}
