import { api } from '@/api';
import type { QueryClient } from '@tanstack/react-query';

const SESSION_SYNC_MAX_ATTEMPTS = 3;
const SESSION_SYNC_RETRY_DELAY_MS = 200;

function waitForSessionRetry(): Promise<void> {
  return new Promise<void>((resolve) => {
    window.setTimeout(() => {
      resolve();
    }, SESSION_SYNC_RETRY_DELAY_MS);
  });
}

export async function syncFreshAuthSession(
  queryClient: QueryClient
): Promise<void> {
  await queryClient.cancelQueries({ queryKey: api.auth.keys.getSession });
  queryClient.removeQueries({ queryKey: api.auth.keys.getSession });

  for (let attempt = 0; attempt < SESSION_SYNC_MAX_ATTEMPTS; attempt += 1) {
    const sessionResponse = await queryClient.fetchQuery({
      queryKey: api.auth.keys.getSession,
      queryFn: api.auth.functions.getFreshSession,
      staleTime: 0
    });

    if (sessionResponse?.data?.user) {
      return;
    }

    if (attempt < SESSION_SYNC_MAX_ATTEMPTS - 1) {
      await waitForSessionRetry();
    }
  }
}
