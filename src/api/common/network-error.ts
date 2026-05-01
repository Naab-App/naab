import { isBrowserOffline, useConnectionStore } from '@/stores/connection';

const NETWORK_ERROR_MESSAGES = [
  'failed to fetch',
  'network',
  'connection refused',
  'err_connection_refused',
  'load failed'
] as const;

export interface ApiNetworkError extends Error {
  isNetworkError: true;
  endpoint?: string;
}

export function isFetchNetworkError(error: unknown): boolean {
  if (!(error instanceof TypeError)) {
    return false;
  }

  const message = error.message.toLowerCase();

  return NETWORK_ERROR_MESSAGES.some((networkErrorMessage) =>
    message.includes(networkErrorMessage)
  );
}

export function markBackendDownForNetworkError(): void {
  const { issue, setIssue } = useConnectionStore.getState();
  if (issue !== 'offline' && !isBrowserOffline()) {
    setIssue('backend-down');
  }
}

export function createApiNetworkError(options?: {
  endpoint?: string;
}): ApiNetworkError {
  const error = new Error(
    'Network error: Unable to connect to server'
  ) as ApiNetworkError;
  error.isNetworkError = true;
  if (options?.endpoint) {
    error.endpoint = options.endpoint;
  }

  return error;
}
