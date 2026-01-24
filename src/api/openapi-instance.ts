import createClient from 'openapi-fetch';

import type { paths } from '../@types/generated/api';
import { useHealthCheckStore } from '@/stores/health-check';

interface HttpError extends Error {
  response: {
    status: number;
    statusText: string;
    data: unknown;
  };
  status: number;
  code?: string;
  endpoint?: string;
  isNetworkError?: boolean;
}

const commonHeaders = {
  'Content-Type': 'application/json'
};

function extractEndpoint(input: RequestInfo): string {
  const url = typeof input === 'string' ? input : input.url;
  try {
    const urlObj = new URL(url);
    return urlObj.pathname;
  } catch {
    if (url.startsWith('/')) {
      return url.split('?')[0];
    }
    const pathMatch = url.match(/\/api\/[^?]*/);
    return pathMatch ? pathMatch[0] : url;
  }
}

function isNetworkError(error: unknown): boolean {
  if (error instanceof TypeError) {
    const message = error.message.toLowerCase();
    return (
      message.includes('failed to fetch') ||
      message.includes('network') ||
      message.includes('connection refused') ||
      message.includes('err_connection_refused') ||
      message.includes('load failed')
    );
  }
  return false;
}

const AUTH_ROUTES = ['/sign-in', '/sign-up', '/verify-email', '/verify-otp', '/forgot-password', '/set-new-password', '/accept-invitation', '/create-clinic', '/select-clinic'];
function isOnAuthRoute(): boolean {
  if (typeof window === 'undefined') return false;
  return AUTH_ROUTES.some((route) => window.location.pathname.startsWith(route));
}

let isRedirectingToSignIn = false;
function handleUnauthorized(): void {
  if (isRedirectingToSignIn || isOnAuthRoute()) return;
  isRedirectingToSignIn = true;
  window.location.href = '/sign-in';
}

const customFetch = async (input: RequestInfo, init?: RequestInit) => {
  const requestInit: RequestInit = {
    ...init,
    credentials: 'include'
  };

  let res: Response;
  try {
    res = await fetch(input, requestInit);
  } catch (fetchError) {
    if (isNetworkError(fetchError)) {
      useHealthCheckStore.getState().setBackendDown(true);
      const error = new Error('Network error: Unable to connect to server') as HttpError;
      error.isNetworkError = true;
      error.endpoint = extractEndpoint(input);
      throw error;
    }
    throw fetchError;
  }

  // If we got a response, backend is up
  useHealthCheckStore.getState().setBackendDown(false);

  if (!res.ok) {
    // Only redirect to sign-in on 401 if we're sure the token is invalid
    // (i.e., the backend responded with 401, not a network error)
    if (res.status === 401) {
      handleUnauthorized();
    }
    let errorMessage = `HTTP error! status: ${res.status}`;
    let errorCode: string | undefined;
    let errorResponseData: unknown = undefined;
    const text = await res.text();

    try {
      const errorData = JSON.parse(text);
      errorResponseData = errorData;
      if (errorData?.error?.message) {
        errorMessage = errorData.error.message;
      } else if (errorData?.message) {
        errorMessage = errorData.message;
      }
      if (errorData?.error?.details?.code) {
        errorCode = errorData.error.details.code;
      } else if (errorData?.error?.code) {
        errorCode = errorData.error.code;
      } else if (errorData?.code) {
        errorCode = errorData.code;
      }
    } catch {
      errorResponseData = text;
      if (text) {
        errorMessage = text;
      }
    }

    const error = new Error(errorMessage) as HttpError;
    error.response = {
      status: res.status,
      statusText: res.statusText,
      data: errorResponseData ?? errorMessage
    };
    error.status = res.status;
    error.endpoint = extractEndpoint(input);
    if (errorCode) {
      error.code = errorCode;
    }
    throw error;
  }

  return res;
};

export const apiClient = createClient<paths>({
  baseUrl: import.meta.env.VITE_API_BASE_URL,
  headers: commonHeaders,
  fetch: customFetch
});
