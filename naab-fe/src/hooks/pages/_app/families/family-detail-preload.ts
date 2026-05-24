import { useCallback, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { prefetchFamilyAssignMembersDialogQueries } from '@/hooks/pages/_app/families/family-assign-members-dialog-prefetch';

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

      prefetchFamilyAssignMembersDialogQueries(queryClient, familyId);
    },
    [queryClient, router]
  );
}
