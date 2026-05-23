import { useCallback, useRef } from 'react';
import { queries as familyQueries } from '@/lib/convex/data/families/queries';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { prefetchFamilyAssignMembersDialogQueries } from '@/hooks/pages/_app/families/family-assign-members-dialog-prefetch';
import { prefetchQuery } from '@/utils/common/prefetch-query';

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
