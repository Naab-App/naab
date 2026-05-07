import { S3Client } from "@aws-sdk/client-s3";
import type { Uint8ArrayBlobAdapter } from "@smithy/util-stream";
export interface AwsS3Config {
    region: string;
    bucket: string;
    accessKeyId: string;
    secretAccessKey: string;
}
export declare function getS3PublicBaseUrl(): string | null;
export declare function publicUrlForS3ObjectKey(key: string): string | null;
export declare function requireAwsS3Config(): AwsS3Config;
export declare function getS3Client(): S3Client;
export declare function getS3BucketName(): string;
export declare function presignPutObject(args: {
    key: string;
    contentType: string;
    cacheControl?: string;
}): Promise<string>;
export declare function presignGetObject(key: string, expiresInSeconds?: number): Promise<string>;
export declare function headObject(key: string): Promise<{
    contentType: string | undefined;
    contentLength: number | undefined;
}>;
export declare function deleteObject(key: string): Promise<void>;
export declare function putObjectBytes(args: {
    key: string;
    body: Uint8Array | Uint8ArrayBlobAdapter;
    contentType: string;
    cacheControl?: string;
}): Promise<void>;
export declare function safeDeleteObject(key: string | undefined | null): Promise<void>;
