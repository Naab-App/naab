import { appEnv } from '@/config/env';
import { apiClient, isLoggingOut } from '../openapi-instance';
import type {
  DeleteFileInput,
  PresignedUploadInput,
  PresignedUploadResult,
  UploadConfigResponse
} from './types';

interface ApiErrorResponse {
  success?: boolean;
  error?: {
    message?: string;
    code?: string;
    status?: number;
  };
  path?: string;
}

interface HttpError extends Error {
  response?: {
    status: number;
    statusText: string;
    data: string;
  };
  status?: number;
  code?: string;
  endpoint?: string;
}

const baseUrl = appEnv.VITE_API_BASE_URL;
const CSRF_COOKIE_NAME = 'naab.csrf_token';
const CSRF_HEADER_NAME = 'x-csrf-token';

function getCookieValue(name: string): string | undefined {
  if (typeof document === 'undefined') {
    return undefined;
  }

  const cookiePrefix = `${name}=`;
  const cookie = document.cookie
    .split(';')
    .map((entry) => entry.trim())
    .find((entry) => entry.startsWith(cookiePrefix));

  if (!cookie) {
    return undefined;
  }

  return decodeURIComponent(cookie.slice(cookiePrefix.length));
}

function createJsonHeaders(): Headers {
  const headers = new Headers({ 'Content-Type': 'application/json' });
  const csrfToken = getCookieValue(CSRF_COOKIE_NAME);
  if (csrfToken) {
    headers.set(CSRF_HEADER_NAME, csrfToken);
  }

  return headers;
}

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

  let endpoint: string | undefined;

  if (text) {
    try {
      const parsed = JSON.parse(text) as ApiErrorResponse & {
        message?: string;
        code?: string;
      };
      if (parsed.error?.message) {
        errorMessage = parsed.error.message;
      } else if (parsed.message) {
        errorMessage = parsed.message;
      } else {
        errorMessage = text;
      }
      if (parsed.error?.code) {
        errorCode = parsed.error.code;
      } else if (parsed.code) {
        errorCode = parsed.code;
      }
      if (parsed.path) {
        endpoint = parsed.path;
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
  if (endpoint) {
    error.endpoint = endpoint;
  }
  throw error;
}

async function getPresignedUploadUrlFn(
  body: PresignedUploadInput
): Promise<PresignedUploadResult> {
  if (isLoggingOut()) {
    throw new DOMException('Request aborted during logout', 'AbortError');
  }
  const response = await fetch(`${baseUrl}/api/v1/uploads/presigned-url`, {
    method: 'POST',
    credentials: 'include',
    headers: createJsonHeaders(),
    body: JSON.stringify(body)
  });

  return parseJsonResponse<PresignedUploadResult>(
    response,
    'Failed to get upload URL'
  );
}

async function uploadToPresignedUrlFn(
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

async function deleteFileFn(input: DeleteFileInput): Promise<void> {
  if (isLoggingOut()) {
    throw new DOMException('Request aborted during logout', 'AbortError');
  }
  const response = await fetch(`${baseUrl}/api/v1/uploads/file`, {
    method: 'DELETE',
    credentials: 'include',
    headers: createJsonHeaders(),
    body: JSON.stringify(input)
  });

  await parseJsonResponse<void>(response, 'Failed to delete uploaded file');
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
