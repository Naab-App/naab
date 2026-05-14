import { queries as familyQueries } from '@/lib/convex/data/families/queries';
import { queries as patientQueries } from '@/lib/convex/data/patients/queries';
import { type QueryClient } from '@tanstack/react-query';

type PrefetchQueryArg = Parameters<QueryClient['prefetchQuery']>[0];

/** Matches `PICKER_PAGE_SIZE` in FamilyDetailsDialog. */
export const FAMILY_ASSIGN_MEMBERS_PICKER_PAGE_SIZE = 100;

function prefetchQuery(queryClient: QueryClient, options: unknown): void {
  void queryClient
    .prefetchQuery(options as PrefetchQueryArg)
    .catch(() => undefined);
}

/**
 * Warms queries used while the assign-members (`FamilyDetailsDialog`) is open:
 * family detail, global patient totals, filtered totals, first picker page (empty search).
 */
export function prefetchFamilyAssignMembersDialogQueries(
  queryClient: QueryClient,
  familyId: string
): void {
  if (!familyId.length) {
    return;
  }

  prefetchQuery(queryClient, familyQueries.detail(familyId));
  prefetchQuery(queryClient, patientQueries.list({ page: 1, limit: 1 }));
  prefetchQuery(
    queryClient,
    patientQueries.list({
      page: 1,
      limit: 1,
      excludeFamilyId: familyId
    })
  );
  prefetchQuery(
    queryClient,
    patientQueries.list({
      page: 1,
      limit: FAMILY_ASSIGN_MEMBERS_PICKER_PAGE_SIZE,
      search: undefined,
      excludeFamilyId: familyId,
      sortBy: 'fullName',
      sortOrder: 'asc'
    })
  );
}
