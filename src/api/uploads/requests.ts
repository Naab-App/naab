import { ensureData } from '../common/api-helpers';
import { apiClient, isLoggingOut } from '../openapi-instance';
import type {
  DeleteFileInput,
  PresignedUploadInput,
  PresignedUploadResult,
  UploadConfigResponse
} from './types';

async function getPresignedUploadUrlFn(
  body: PresignedUploadInput
): Promise<PresignedUploadResult> {
  if (isLoggingOut()) {
    throw new DOMException('Request aborted during logout', 'AbortError');
  }
  const response = await apiClient.POST('/api/v1/uploads/presigned-url', {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- OpenAPI union is stricter than our PresignedUploadInput
    body: body as any
  });

  return ensureData(
    response.data,
    '/api/v1/uploads/presigned-url'
  ) as PresignedUploadResult;
}

async function uploadToPresignedUrlFn(
  uploadUrl: string,
  file: File,
  endpoint?: string
): Promise<void> {
  const response = await fetch(uploadUrl, {
    method: 'PUT',
    headers: {
      'Content-Type': file.type || 'application/octet-stream'
    },
    body: file
  });

  if (!response.ok) {
    const error = new Error(
      `Failed to upload file: ${response.statusText}`
    ) as Error & {
      status?: number;
      endpoint?: string;
    };
    error.status = response.status;
    error.endpoint = endpoint;

    throw error;
  }
}

async function deleteFileFn(input: DeleteFileInput): Promise<void> {
  if (isLoggingOut()) {
    throw new DOMException('Request aborted during logout', 'AbortError');
  }
  await apiClient.DELETE('/api/v1/uploads/file', {
    body: input
  });
}

async function getUploadConfigFn(): Promise<UploadConfigResponse> {
  const response = await apiClient.GET('/api/v1/uploads/config');
  if (response.data === undefined) {
    throw new Error('No data returned from upload config');
  }

  return response.data as UploadConfigResponse;
}

function getPublicUrlFromPresignedUrl(uploadUrl: string): string {
  try {
    const url = new URL(uploadUrl);
    url.search = '';
    url.hash = '';

    return url.toString();
  } catch {
    return uploadUrl.split('?')[0] ?? uploadUrl;
  }
}

export const functions = {
  getUploadConfig: getUploadConfigFn,
  getPresignedUploadUrl: getPresignedUploadUrlFn,
  uploadToPresignedUrl: uploadToPresignedUrlFn,
  deleteFile: deleteFileFn,
  getPublicUrlFromPresignedUrl
};

export {
  getUploadConfigFn,
  getPresignedUploadUrlFn,
  uploadToPresignedUrlFn,
  deleteFileFn,
  getPublicUrlFromPresignedUrl
};
