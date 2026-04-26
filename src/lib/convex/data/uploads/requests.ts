import { api as convexApi } from '@/lib/convex/api';
import { requireConvexClient } from '@/lib/convex/client';
import { toUploadConfigRequestArgs } from '@/lib/convex/data/uploads/queries';
import type {
  DeleteFileInput,
  DeleteFileResponse,
  PresignedUploadInput,
  PresignedUploadResult,
  UploadConfigResponse
} from '@/lib/convex/data/uploads/types';
import { castConvexArgs } from '@/lib/convex/ids';
import { uploadFileToConvexStorage } from '@/lib/convex/storage';
import type { FunctionArgs } from 'convex/server';

async function getUploadConfigFn(): Promise<UploadConfigResponse> {
  return await requireConvexClient().query(
    convexApi.uploads.getConfig,
    toUploadConfigRequestArgs()
  );
}

async function getPresignedUploadUrlFn(
  body: PresignedUploadInput
): Promise<PresignedUploadResult> {
  return await requireConvexClient().mutation(
    convexApi.uploads.generateUploadUrl,
    { category: body.category }
  );
}

async function uploadToPresignedUrlFn(
  uploadUrl: string,
  file: File
): Promise<string> {
  return await uploadFileToConvexStorage(
    uploadUrl,
    file,
    file.type || 'application/octet-stream'
  );
}

async function deleteFileFn(
  input: DeleteFileInput
): Promise<DeleteFileResponse> {
  return await requireConvexClient().mutation(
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
  deleteFileFn,
  getPresignedUploadUrlFn,
  getUploadConfigFn,
  uploadToPresignedUrlFn
};
