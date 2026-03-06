import type { paths } from '@/@types/generated/api';
import { appEnv } from '@/config/env';
import {
  addSentryBreadcrumb,
  captureException,
  trackApiCall
} from '@/integrations/sentry';
import { performFullLogout, registerSetLoggingOutGlobal } from '@/lib/logout';
import createClient from 'openapi-fetch';
import { useConnectionStore } from '@/stores/connection';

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
  isPermissionError?: boolean;
}

const commonHeaders = {
  'Content-Type': 'application/json'
};
const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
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

function resolveMethod(input: RequestInfo, init?: RequestInit): string {
  if (init?.method) {
    return init.method.toUpperCase();
  }

  if (typeof Request !== 'undefined' && input instanceof Request) {
    return input.method.toUpperCase();
  }

  return 'GET';
}

function withCsrfHeader(input: RequestInfo, init?: RequestInit): RequestInit {
  const method = resolveMethod(input, init);
  if (!MUTATING_METHODS.has(method)) {
    return init ?? {};
  }

  const csrfToken = getCookieValue(CSRF_COOKIE_NAME);
  if (!csrfToken) {
    return init ?? {};
  }

  const requestHeaders =
    typeof Request !== 'undefined' && input instanceof Request
      ? input.headers
      : undefined;
  const headers = new Headers(requestHeaders);
  if (init?.headers) {
    const initHeaders = new Headers(init.headers);
    initHeaders.forEach((value, key) => {
      headers.set(key, value);
    });
  }
  headers.set(CSRF_HEADER_NAME, csrfToken);

  return {
    ...(init ?? {}),
    headers
  };
}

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

function isHealthEndpoint(input: RequestInfo): boolean {
  const url = typeof input === 'string' ? input : input.url;

  return url.includes('/api/v1/health');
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

const AUTH_ROUTES = [
  '/sign-in',
  '/sign-up',
  '/verify-email',
  '/verify-otp',
  '/forgot-password',
  '/set-new-password',
  '/accept-invitation',
  '/create-clinic',
  '/select-clinic'
];

function isOnAuthRoute(): boolean {
  if (typeof window === 'undefined') return false;

  return AUTH_ROUTES.some((route) =>
    window.location.pathname.startsWith(route)
  );
}

let isRedirectingToSignIn = false;
let refreshPromise: Promise<boolean> | null = null;
let isLoggingOutGlobal = false;

export function setLoggingOutGlobal(value: boolean): void {
  isLoggingOutGlobal = value;
}

registerSetLoggingOutGlobal(setLoggingOutGlobal);

export function isLoggingOut(): boolean {
  return isLoggingOutGlobal;
}

export function resetUnauthorizedRedirectState(): void {
  isRedirectingToSignIn = false;
}

export function isPermissionError(error: unknown): boolean {
  if (error && typeof error === 'object') {
    const httpError = error as HttpError;

    return httpError.isPermissionError === true || httpError.status === 403;
  }

  return false;
}

function handleUnauthorized(): void {
  if (isRedirectingToSignIn || isOnAuthRoute()) return;
  isRedirectingToSignIn = true;
  performFullLogout();
}

async function verifySession(): Promise<boolean> {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    try {
      const response = await fetch(
        `${appEnv.VITE_API_BASE_URL}/api/auth/get-session?disableCookieCache=true`,
        { credentials: 'include' }
      );
      if (response.ok) {
        const data = await response.json();
        const hasValidSession = !!data?.user;
        if (hasValidSession) {
          isRedirectingToSignIn = false;
        }

        return hasValidSession;
      }

      return false;
    } catch {
      return false;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

function createHttpError(
  res: Response,
  errorMessage: string,
  errorCode: string | undefined,
  errorResponseData: unknown,
  input: RequestInfo
): HttpError {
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

  return error;
}

function parseErrorResponse(text: string): {
  message: string;
  code: string | undefined;
  data: unknown;
} {
  let errorMessage = 'Unknown error';
  let errorCode: string | undefined;
  let errorResponseData: unknown = text;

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
    if (text) {
      errorMessage = text;
    }
  }

  return { message: errorMessage, code: errorCode, data: errorResponseData };
}

const customFetch = async (
  input: RequestInfo,
  init?: RequestInit,
  isRetry = false
): Promise<Response> => {
  if (isLoggingOutGlobal) {
    throw new DOMException('Request aborted during logout', 'AbortError');
  }

  const { issue: currentIssue } = useConnectionStore.getState();
  if (currentIssue === 'rate-limited' && !isHealthEndpoint(input)) {
    throw new DOMException('Request blocked: rate limit active', 'AbortError');
  }

  const requestInit: RequestInit = {
    ...withCsrfHeader(input, init),
    credentials: 'include'
  };

  const method = resolveMethod(input, init);
  const endpoint = extractEndpoint(input);
  const startTime = performance.now();

  addSentryBreadcrumb({
    category: 'api',
    message: `${method} ${endpoint}`,
    level: 'info',
    data: { method, endpoint }
  });

  let res: Response;
  try {
    res = await fetch(input, requestInit);
  } catch (fetchError) {
    if (isNetworkError(fetchError)) {
      const { issue, setIssue } = useConnectionStore.getState();
      if (issue !== 'offline') {
        setIssue('backend-down');
      }
      const error = new Error(
        'Network error: Unable to connect to server'
      ) as HttpError;
      error.isNetworkError = true;
      error.endpoint = endpoint;

      trackApiCall(method, endpoint, 0, performance.now() - startTime);
      captureException(error, { method, endpoint });

      throw error;
    }
    throw fetchError;
  }

  const durationMs = performance.now() - startTime;
  trackApiCall(method, endpoint, res.status, durationMs);

  const { issue, setIssue } = useConnectionStore.getState();
  if (issue === 'backend-down' || issue === 'rate-limited') {
    setIssue(null);
  }

  if (!res.ok) {
    if (res.status === 429) {
      setIssue('rate-limited');
      throw new DOMException('Request rate limited', 'AbortError');
    }

    if (res.status === 401 && !isRetry && !isOnAuthRoute()) {
      const sessionValid = await verifySession();
      if (sessionValid) {
        return customFetch(input, init, true);
      }
      handleUnauthorized();
    }

    const text = await res.text();
    const { message, code, data } = parseErrorResponse(text);
    const errorMessage = message || `HTTP error! status: ${res.status}`;
    const httpError = createHttpError(res, errorMessage, code, data, input);

    if (res.status === 403) {
      httpError.isPermissionError = true;
    }

    if (res.status >= 500) {
      captureException(httpError, {
        method,
        endpoint,
        status: res.status,
        error_code: code
      });
    }

    throw httpError;
  }

  return res;
};

export const apiClient = createClient<paths>({
  baseUrl: appEnv.VITE_API_BASE_URL,
  headers: commonHeaders,
  fetch: customFetch
});
