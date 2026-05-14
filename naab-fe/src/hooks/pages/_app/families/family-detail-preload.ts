import { useCallback, useRef } from 'react';
import { queries as familyQueries } from '@/lib/convex/data/families/queries';
import { type QueryClient, useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { prefetchFamilyAssignMembersDialogQueries } from '@/hooks/pages/_app/families/family-assign-members-dialog-prefetch';

type PrefetchQueryArg = Parameters<QueryClient['prefetchQuery']>[0];

/** Convex suspense query descriptors are not assignable to prefetchQuery generics; narrow at runtime. */
function prefetchQuery(queryClient: QueryClient, options: unknown) {
  void queryClient
    .prefetchQuery(options as PrefetchQueryArg)
    .catch(() => undefined);
}

export function useFamilyDetailPreload() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const warmedFamilyIdsRef = useRef<Set<string>>(new Set());

  return useCallback(
    (familyId: string) => {
      if (!familyId || warmedFamilyIdsRef.current.has(familyId)) {
        return;
      }

      warmedFamilyIdsRef.current.add(familyId);

      void router
        .preloadRoute({
          to: '/families/$familyId',
          params: { familyId }
        })
        .catch(() => {
          warmedFamilyIdsRef.current.delete(familyId);
        });

      prefetchQuery(queryClient, familyQueries.detail(familyId));
      prefetchFamilyAssignMembersDialogQueries(queryClient, familyId);
    },
    [queryClient, router]
  );
}
