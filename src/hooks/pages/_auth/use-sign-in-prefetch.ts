import { useCallback, useRef } from 'react';

import {
  clinicsWithOwnerQueryOptions,
  userInvitationsQueryOptions
} from '@/api/clinics';
import { useQueryClient } from '@tanstack/react-query';

export function useSignInPrefetch() {
  const queryClient = useQueryClient();
  const shouldPrefetch = useRef(false);
  const credentialsHash = useRef<string | null>(null);

  // Set flag on hover (will trigger prefetch after sign-in)
  const onHover = useCallback((email: string, password: string) => {
    const hash = `${email}:${password}`;
    credentialsHash.current = hash;
    shouldPrefetch.current = true;
  }, []);

  // Invalidate if credentials change
  const invalidate = useCallback((email: string, password: string) => {
    const hash = `${email}:${password}`;
    if (credentialsHash.current !== hash) {
      shouldPrefetch.current = false;
      credentialsHash.current = null;
    }
  }, []);

  // Call after sign-in success, before navigation
  const prefetchPostSignInData = useCallback(() => {
    if (!shouldPrefetch.current) return;

    // Fire-and-forget prefetches
    queryClient.prefetchQuery(clinicsWithOwnerQueryOptions());
    queryClient.prefetchQuery(userInvitationsQueryOptions());

    // Reset state
    shouldPrefetch.current = false;
    credentialsHash.current = null;
  }, [queryClient]);

  return {
    onHover,
    invalidate,
    prefetchPostSignInData,
    shouldPrefetch: () => shouldPrefetch.current
  };
}
