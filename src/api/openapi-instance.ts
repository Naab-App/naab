import createClient from 'openapi-fetch';

import type { paths } from '../@types/generated/api';

interface HttpError extends Error {
  response: {
    status: number;
    statusText: string;
    data: unknown;
  };
  status: number;
  code?: string;
  endpoint?: string;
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

const customFetch = async (input: RequestInfo, init?: RequestInit) => {
  const requestInit: RequestInit = {
    ...init,
    credentials: 'include'
  };

  const res = await fetch(input, requestInit);

  if (!res.ok) {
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
