import { appEnv } from '@/config/env';
import { performFullLogout } from '@/lib/logout';
import { isBrowserOffline, useConnectionStore } from '@/stores/connection';

interface AuthenticatedFetchError extends Error {
  status?: number;
  isNetworkError?: boolean;
}

function isNetworkError(error: unknown): boolean {
  if (error instanceof TypeError) {
    const message = error.message.toLowerCase();

    return (
      message.includes('failed to fetch') ||
      message.includes('network') ||
      message.includes('connection refused') ||
      message.includes('load failed')
    );
  }

  return false;
}

export async function authenticatedFetch(
  path: string,
  init?: RequestInit
): Promise<Response> {
  const url = `${appEnv.VITE_API_BASE_URL}${path}`;
  const requestInit: RequestInit = {
    ...init,
    credentials: 'include'
  };

  let response: Response;
  try {
    response = await fetch(url, requestInit);
  } catch (fetchError) {
    if (isNetworkError(fetchError)) {
      const { issue, setIssue } = useConnectionStore.getState();
      if (issue !== 'offline' && !isBrowserOffline()) {
        setIssue('backend-down');
      }
      const error = new Error(
        'Network error: Unable to connect to server'
      ) as AuthenticatedFetchError;
      error.isNetworkError = true;
      throw error;
    }
    throw fetchError;
  }

  if (response.status === 401) {
    performFullLogout();
  }

  return response;
}
