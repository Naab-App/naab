import { api as convexApi } from '@/lib/convex/api';
import { castConvexArgs } from '@/lib/convex/cast-convex-args';
import { convexClient } from '@/lib/convex/client';
import type { FunctionArgs } from 'convex/server';
import { uploadFileToConvexStorage } from '@/lib/convex/convex-storage-upload';
import type {
  DeleteFileInput,
  PresignedUploadInput,
  PresignedUploadResult,
  UploadConfigResponse
} from '@/lib/convex/api';

function requireConvexClient() {
  if (!convexClient) {
    throw new Error('Convex client is not configured');
  }

  return convexClient;
}

async function getUploadConfigFn(): Promise<UploadConfigResponse> {
  return await requireConvexClient().query(convexApi.uploads.getConfig, {});
}

async function getPresignedUploadUrlFn(
  body: PresignedUploadInput
): Promise<PresignedUploadResult> {
  const result = await requireConvexClient().mutation(
    convexApi.uploads.generateUploadUrl,
    { category: body.category }
  );

  return { uploadUrl: result.uploadUrl };
}

async function uploadToPresignedUrlFn(
  uploadUrl: string,
  file: File,
  _endpoint?: string
): Promise<void> {
  await uploadFileToConvexStorage(
    uploadUrl,
    file,
    file.type || 'application/octet-stream'
  );
}

async function deleteFileFn(input: DeleteFileInput): Promise<void> {
  await requireConvexClient().mutation(
    convexApi.uploads.deleteFile,
    castConvexArgs<FunctionArgs<typeof convexApi.uploads.deleteFile>>({
      storageId: input.storageId
    })
  );
}

export const functions = {
  getUploadConfig: getUploadConfigFn,
  getPresignedUploadUrl: getPresignedUploadUrlFn,
  uploadToPresignedUrl: uploadToPresignedUrlFn,
  deleteFile: deleteFileFn
};

export {
  getUploadConfigFn,
  getPresignedUploadUrlFn,
  uploadToPresignedUrlFn,
  deleteFileFn
};
