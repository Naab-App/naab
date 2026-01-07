import createClient from 'openapi-fetch';

import type { paths } from '../@types/generated/api';

interface HttpError extends Error {
  response: {
    status: number;
    statusText: string;
    data: string;
  };
  status: number;
  code?: string;
}

const commonHeaders = {
  'Content-Type': 'application/json'
};

const customFetch = async (input: RequestInfo, init?: RequestInit) => {
  const requestInit: RequestInit = {
    ...init,
    credentials: 'include'
  };

  const res = await fetch(input, requestInit);

  if (!res.ok) {
    let errorMessage = `HTTP error! status: ${res.status}`;
    let errorCode: string | undefined;
    const text = await res.text();

    try {
      const errorData = JSON.parse(text);
      // Backend returns errors as: { success: false, error: { message, code, status, details } }
      if (errorData?.error?.message) {
        errorMessage = errorData.error.message;
      } else if (errorData?.message) {
        errorMessage = errorData.message;
      }
      // Get the specific error code from details (e.g., SUBSCRIPTION_LIMIT_REACHED)
      // or fall back to the general error code (e.g., FORBIDDEN)
      if (errorData?.error?.details?.code) {
        errorCode = errorData.error.details.code;
      } else if (errorData?.error?.code) {
        errorCode = errorData.error.code;
      } else if (errorData?.code) {
        errorCode = errorData.code;
      }
    } catch {
      if (text) {
        errorMessage = text;
      }
    }

    const error = new Error(errorMessage) as HttpError;
    error.response = {
      status: res.status,
      statusText: res.statusText,
      data: errorMessage
    };
    error.status = res.status;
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
