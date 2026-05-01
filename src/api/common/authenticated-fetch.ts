import { appEnv } from '@/config/env';
import { performFullLogout } from '@/lib/logout';
import {
  createApiNetworkError,
  isFetchNetworkError,
  markBackendDownForNetworkError
} from './network-error';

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
    if (isFetchNetworkError(fetchError)) {
      markBackendDownForNetworkError();

      throw createApiNetworkError();
    }
    throw fetchError;
  }

  if (response.status === 401) {
    performFullLogout();
  }

  return response;
}
