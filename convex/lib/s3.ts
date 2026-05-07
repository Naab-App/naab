import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import type { Uint8ArrayBlobAdapter } from "@smithy/util-stream";
import { AppError, ERROR_CODES } from "./errors";

const PRESIGNED_PUT_TTL_SECONDS = 60 * 15;
const PRESIGNED_GET_TTL_SECONDS = 60 * 15;

let cachedClient: S3Client | null = null;

export interface AwsS3Config {
  region: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
}

export function getS3PublicBaseUrl(): string | null {
  const raw = process.env.S3_PUBLIC_URL_BASE?.trim();
  if (!raw) {
    return null;
  }
  return raw.replace(/\/$/, "");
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

export function requireAwsS3Config(): AwsS3Config {
  const region = process.env.AWS_REGION?.trim();
  const bucket = process.env.AWS_S3_BUCKET?.trim();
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
  const bucket = getS3BucketName();
  const client = getS3Client();
  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: args.key,
    ContentType: args.contentType,
    ...(args.cacheControl ? { CacheControl: args.cacheControl } : {}),
  });
  return await getSignedUrl(client, command, {
    expiresIn: PRESIGNED_PUT_TTL_SECONDS,
  });
}

export async function presignGetObject(
  key: string,
  expiresInSeconds: number = PRESIGNED_GET_TTL_SECONDS,
): Promise<string> {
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
  const bucket = getS3BucketName();
  const client = getS3Client();
  await client.send(
    new DeleteObjectCommand({ Bucket: bucket, Key: key }),
  );
}

export async function putObjectBytes(args: {
  key: string;
  body: Uint8Array | Uint8ArrayBlobAdapter;
  contentType: string;
  cacheControl?: string;
}): Promise<void> {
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
