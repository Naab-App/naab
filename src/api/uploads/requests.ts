import { isLoggingOut } from '../openapi-instance';
import type {
  DeleteFileInput,
  PresignedUploadInput,
  PresignedUploadResult,
  StorageConfigResponse
} from './types';

interface HttpError extends Error {
  response?: {
    status: number;
    statusText: string;
    data: string;
  };
  status?: number;
  code?: string;
}

const baseUrl = import.meta.env.VITE_API_BASE_URL;

async function parseJsonResponse<T>(
  response: Response,
  fallbackMessage: string
): Promise<T> {
  if (response.ok) {
    if (response.status === 204) {
      return undefined as T;
    }
    const text = await response.text();
    if (!text) {
      return undefined as T;
    }
    try {
      return JSON.parse(text) as T;
    } catch {
      return text as unknown as T;
    }
  }

  const text = await response.text();
  let errorMessage = fallbackMessage;
  let errorCode: string | undefined;

  if (text) {
    try {
      const parsed = JSON.parse(text) as { message?: string; code?: string };
      if (parsed.message) {
        errorMessage = parsed.message;
      } else {
        errorMessage = text;
      }
      if (parsed.code) {
        errorCode = parsed.code;
      }
    } catch {
      errorMessage = text;
    }
  }

  const error = new Error(errorMessage) as HttpError;
  error.response = {
    status: response.status,
    statusText: response.statusText,
    data: errorMessage
  };
  error.status = response.status;
  if (errorCode) {
    error.code = errorCode;
  }
  throw error;
}

export async function getUploadConfigFn(): Promise<StorageConfigResponse> {
  if (isLoggingOut()) {
    throw new Error('Request blocked: logging out');
  }
  const response = await fetch(`${baseUrl}/api/v1/uploads/config`, {
    method: 'GET',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' }
  });

  return parseJsonResponse<StorageConfigResponse>(
    response,
    'Failed to load upload configuration'
  );
}

export async function getPresignedUploadUrlFn(
  body: PresignedUploadInput
): Promise<PresignedUploadResult> {
  if (isLoggingOut()) {
    throw new Error('Request blocked: logging out');
  }
  const response = await fetch(`${baseUrl}/api/v1/uploads/presigned-url`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });

  return parseJsonResponse<PresignedUploadResult>(
    response,
    'Failed to get upload URL'
  );
}

export async function uploadToPresignedUrlFn(
  uploadUrl: string,
  file: File
): Promise<void> {
  const response = await fetch(uploadUrl, {
    method: 'PUT',
    headers: {
      'Content-Type': file.type || 'application/octet-stream'
    },
    body: file
  });

  if (!response.ok) {
    throw new Error(`Failed to upload image: ${response.statusText}`);
  }
}

export async function deleteFileFn(input: DeleteFileInput): Promise<void> {
  if (isLoggingOut()) {
    throw new Error('Request blocked: logging out');
  }
  const response = await fetch(`${baseUrl}/api/v1/uploads/file`, {
    method: 'DELETE',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input)
  });

  await parseJsonResponse<void>(response, 'Failed to delete uploaded file');
}

export function getPublicUrlFromPresignedUrl(uploadUrl: string): string {
  try {
    const url = new URL(uploadUrl);
    url.search = '';
    url.hash = '';
    return url.toString();
  } catch {
    return uploadUrl.split('?')[0] ?? uploadUrl;
  }
}
